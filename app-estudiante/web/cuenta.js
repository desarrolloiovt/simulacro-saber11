/* cuenta.js — cuentas y marcador de puntos para la app de estudiantes.
   Funciona sin conexión: si la nube (Supabase) no responde, la cuenta queda
   guardada en este dispositivo. Cuando la nube está disponible, la cuenta es
   real (Supabase Auth) y la sesión se conserva para la próxima vez.

   Nada aquí bloquea la app: todas las llamadas de red llevan límite de tiempo. */
window.Saber11Cuenta = (function () {
  "use strict";

  var CFG = window.SABER11_SUPABASE || null;
  var CLAVE_CUENTAS = "simulacro.cuentas.v1";     // cuentas de este dispositivo
  var CLAVE_SESION = "simulacro.sesion.v1";       // sesión activa
  var CLAVE_PUNTOS = "simulacro.puntos.";         // + id de la cuenta
  var ID_INVITADO = "invitado";
  var LIMITE_MS = 6000;

  /* ---------- utilidades de almacenamiento ---------- */
  function leer(clave, porDefecto) {
    try { var v = localStorage.getItem(clave); return v ? JSON.parse(v) : porDefecto; }
    catch (e) { return porDefecto; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); return true; } catch (e) { return false; }
  }
  function borrar(clave) { try { localStorage.removeItem(clave); } catch (e) {} }

  function normalizar(correo) { return String(correo || "").trim().toLowerCase(); }
  function idDe(correo) { return "u:" + normalizar(correo); }

  function invitado() {
    return { id: ID_INVITADO, correo: "", nombre: "Invitado", origen: "local" };
  }

  /* ---------- hash de la clave (solo para cuentas de este dispositivo) ---------- */
  function azar(bytes) {
    var a = new Uint8Array(bytes);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
    else for (var i = 0; i < bytes; i++) a[i] = Math.floor(Math.random() * 256);
    var s = "";
    for (var j = 0; j < a.length; j++) s += ("0" + a[j].toString(16)).slice(-2);
    return s;
  }
  function djb2(texto) {
    var h = 5381;
    for (var i = 0; i < texto.length; i++) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0;
    return ("00000000" + h.toString(16)).slice(-8);
  }
  async function derivar(clave, sal) {
    var material = sal + "|" + clave;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        var enc = new TextEncoder();
        var base = await window.crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveBits"]);
        var bits = await window.crypto.subtle.deriveBits(
          { name: "PBKDF2", salt: enc.encode(sal), iterations: 60000, hash: "SHA-256" }, base, 256);
        return Array.prototype.map.call(new Uint8Array(bits), function (b) {
          return ("0" + b.toString(16)).slice(-2);
        }).join("");
      } catch (e) { /* cae al método simple */ }
    }
    /* Sin SubtleCrypto (por ejemplo al abrir el APK desde file://) se usa un
       resumen sencillo: sirve para que la cuenta no se abra por descuido, no
       como protección criptográfica. */
    return djb2(material) + djb2(material.split("").reverse().join(""));
  }

  /* ---------- nube (Supabase Auth por REST, sin dependencias) ---------- */
  function hayConfig() { return !!(CFG && CFG.url && CFG.publishableKey); }

  async function pedir(ruta, cuerpo, cabeceras) {
    if (!hayConfig()) throw new Error("sin configuracion");
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, LIMITE_MS);
    try {
      var r = await fetch(CFG.url + ruta, {
        method: "POST",
        headers: Object.assign({
          "Content-Type": "application/json",
          "apikey": CFG.publishableKey
        }, cabeceras || {}),
        body: JSON.stringify(cuerpo || {}),
        signal: ctl ? ctl.signal : undefined
      });
      var texto = await r.text();
      var datos = {};
      try { datos = texto ? JSON.parse(texto) : {}; } catch (e) { datos = { mensaje: texto }; }
      return { ok: r.ok, estado: r.status, datos: datos };
    } finally { clearTimeout(t); }
  }

  function mensajeDe(datos) {
    var m = (datos && (datos.error_description || datos.msg || datos.message || datos.error)) || "";
    m = String(m);
    if (/invalid login credentials/i.test(m)) return "Correo o clave incorrectos.";
    if (/already registered|already exists/i.test(m)) return "Ese correo ya tiene cuenta. Usa «Entrar».";
    if (/password should be at least/i.test(m)) return "La clave debe tener al menos 6 caracteres.";
    if (/unable to validate email|invalid email/i.test(m)) return "El correo no parece válido.";
    if (/email not confirmed/i.test(m)) return "Falta confirmar el correo en tu bandeja de entrada.";
    return m || "No fue posible completar la operación.";
  }

  var ultimoEstadoNube = "desconocida";   // 'desconocida' | 'disponible' | 'sin conexion'
  function estadoNube() { return ultimoEstadoNube; }

  function sesionDesdeNube(datos, correo, nombre) {
    if (!datos || !datos.access_token) return null;
    var u = datos.user || {};
    return {
      id: "n:" + (u.id || idDe(correo)),
      correo: u.email || normalizar(correo),
      nombre: nombre || (u.user_metadata && u.user_metadata.nombre) || (u.email || correo),
      origen: "nube",
      token: datos.access_token,
      refresco: datos.refresh_token || null,
      expira: Date.now() + (Number(datos.expires_in || 3600) * 1000)
    };
  }

  async function entrarNube(correo, clave) {
    var r = await pedir("/auth/v1/token?grant_type=password", { email: normalizar(correo), password: clave });
    if (r.ok) { ultimoEstadoNube = "disponible"; return { ok: true, sesion: sesionDesdeNube(r.datos, correo) }; }
    if (r.estado >= 400 && r.estado < 500) { ultimoEstadoNube = "disponible"; return { ok: false, mensaje: mensajeDe(r.datos) }; }
    ultimoEstadoNube = "sin conexion";
    return { ok: false, mensaje: mensajeDe(r.datos), sinConexion: true };
  }

  async function registrarNube(correo, clave, nombre) {
    var r = await pedir("/auth/v1/signup", {
      email: normalizar(correo), password: clave, data: { nombre: nombre || "" }
    });
    if (r.ok) {
      ultimoEstadoNube = "disponible";
      var s = sesionDesdeNube(r.datos, correo, nombre);
      if (s) return { ok: true, sesion: s };
      return { ok: true, requiereConfirmacion: true };
    }
    if (r.estado >= 400 && r.estado < 500) { ultimoEstadoNube = "disponible"; return { ok: false, mensaje: mensajeDe(r.datos) }; }
    ultimoEstadoNube = "sin conexion";
    return { ok: false, mensaje: mensajeDe(r.datos), sinConexion: true };
  }

  /* ---------- cuentas de este dispositivo ---------- */
  function cuentas() { return leer(CLAVE_CUENTAS, {}); }

  async function registrarLocal(correo, clave, nombre) {
    var lista = cuentas();
    var claveCorreo = normalizar(correo);
    if (lista[claveCorreo]) return { ok: false, mensaje: "Ese correo ya tiene cuenta en este dispositivo." };
    var sal = azar(16);
    lista[claveCorreo] = {
      nombre: nombre || claveCorreo,
      sal: sal,
      hash: await derivar(clave, sal),
      creado: new Date().toISOString()
    };
    if (!guardar(CLAVE_CUENTAS, lista)) return { ok: false, mensaje: "No se pudo guardar la cuenta en este dispositivo." };
    return {
      ok: true,
      sesion: { id: idDe(claveCorreo), correo: claveCorreo, nombre: lista[claveCorreo].nombre, origen: "local" }
    };
  }

  async function entrarLocal(correo, clave) {
    var lista = cuentas();
    var claveCorreo = normalizar(correo);
    var c = lista[claveCorreo];
    if (!c) return { ok: false, mensaje: "No hay una cuenta con ese correo en este dispositivo." };
    var hash = await derivar(clave, c.sal);
    if (hash !== c.hash) return { ok: false, mensaje: "Correo o clave incorrectos." };
    return { ok: true, sesion: { id: idDe(claveCorreo), correo: claveCorreo, nombre: c.nombre, origen: "local" } };
  }

  /* ---------- Google Identity Services ---------- */
  var GIS_URL = "https://accounts.google.com/gsi/client";
  var gisCargado = null;
  var alEntrarConGoogle = null;   // callback que pone la vista

  function cargarGIS() {
    if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve(true);
    if (gisCargado) return gisCargado;
    gisCargado = new Promise(function (ok, mal) {
      var s = document.createElement("script");
      s.src = GIS_URL; s.async = true; s.defer = true;
      var terminado = false;
      s.onload = function () { terminado = true; ok(true); };
      s.onerror = function () { terminado = true; mal(new Error("sin conexión con Google")); };
      document.head.appendChild(s);
      setTimeout(function () { if (!terminado) mal(new Error("Google tardó demasiado en responder")); }, 9000);
    });
    return gisCargado;
  }

  function base64url(txt) {
    var s = String(txt || "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return decodeURIComponent(escape(atob(s)));
  }

  /* Lee el token de Google (JWT) y devuelve los datos del estudiante. */
  function datosDelToken(credential) {
    var partes = String(credential || "").split(".");
    if (partes.length < 2) throw new Error("Google devolvió un token inválido");
    var d = JSON.parse(base64url(partes[1]));
    if (!d.sub) throw new Error("Google no devolvió la cuenta");
    return {
      id: "g:" + d.sub,
      correo: d.email || "",
      nombre: d.name || d.email || "Estudiante",
      foto: d.picture || "",
      origen: "google"
    };
  }

  /* Google solo acepta orígenes https:// en este cliente OAuth: con http el
     botón devuelve «Error 400: origin_mismatch». Por eso exigimos https. */
  function googleDisponible() {
    return !!(CFG && CFG.googleClientId) && location.protocol === "https:";
  }

  /* Dibuja el botón oficial «Acceder con Google» dentro del contenedor. */
  async function pintarBotonGoogle(contenedor, cuandoEntra) {
    if (!googleDisponible()) {
      contenedor.innerHTML = location.protocol !== "https:"
        ? '<p class="ayuda">El acceso con Google necesita una dirección segura (https). En este equipo abre <b>https://localhost:8443</b>; en internet, <b>https://banco-saber11.web.app</b>.</p>'
        : '<p class="ayuda">El acceso con Google no está configurado.</p>';
      return false;
    }
    try { await cargarGIS(); } catch (e) {
      contenedor.innerHTML = '<p class="ayuda">' + escapar(e.message) + '.</p>';
      return false;
    }
    window.google.accounts.id.initialize({
      client_id: CFG.googleClientId,
      callback: function (respuesta) {
        try {
          var cuenta = datosDelToken(respuesta && respuesta.credential);
          fijarSesion(cuenta);
          if (cuandoEntra) cuandoEntra(cuenta);
        } catch (e) {
          if (cuandoEntra) cuandoEntra(null, e.message);
        }
      },
      auto_select: false,
      cancel_on_tap_outside: true,
      locale: "es"
    });
    contenedor.innerHTML = "";
    window.google.accounts.id.renderButton(contenedor, {
      type: "standard", theme: "outline", size: "large", text: "signin_with",
      shape: "pill", locale: "es", logo_alignment: "center"
    });
    return true;
  }

  function escapar(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- Facebook Login ---------- */
  var FB_URL = "https://connect.facebook.net/es_LA/sdk.js";
  var fbCargado = null;

  function facebookDisponible() {
    return !!(CFG && CFG.facebookAppId) && !!window.isSecureContext;
  }

  function cargarFacebook() {
    if (window.FB && window.FB.init) return Promise.resolve(true);
    if (fbCargado) return fbCargado;
    fbCargado = new Promise(function (ok, mal) {
      window.fbAsyncInit = function () {
        try {
          window.FB.init({ appId: CFG.facebookAppId, version: "v19.0", cookie: false, xfbml: false });
          ok(true);
        } catch (e) { mal(new Error("No se pudo iniciar Facebook")); }
      };
      var s = document.createElement("script");
      s.src = FB_URL; s.async = true; s.defer = true; s.crossOrigin = "anonymous";
      var terminado = false;
      s.onload = function () { terminado = true; if (window.FB && window.FB.init) window.fbAsyncInit(); };
      s.onerror = function () { terminado = true; mal(new Error("sin conexión con Facebook")); };
      document.head.appendChild(s);
      setTimeout(function () { if (!terminado) mal(new Error("Facebook tardó demasiado en responder")); }, 9000);
    });
    return fbCargado;
  }

  function cuentaDeFacebook(perfil) {
    if (!perfil || !perfil.id) throw new Error("Facebook no devolvió la cuenta");
    return {
      id: "fb:" + perfil.id,
      correo: perfil.email || "",
      nombre: perfil.name || perfil.email || "Estudiante",
      foto: (perfil.picture && perfil.picture.data && perfil.picture.data.url) || "",
      origen: "facebook"
    };
  }

  function entrarConFacebook() {
    return new Promise(function (ok, mal) {
      if (!facebookDisponible()) return mal(new Error("Facebook no está configurado"));
      cargarFacebook().then(function () {
        window.FB.login(function (respuesta) {
          if (!respuesta || !respuesta.authResponse) return mal(new Error("Entrada con Facebook cancelada"));
          window.FB.api("/me", { fields: "id,name,email,picture.width(200)" }, function (perfil) {
            if (!perfil || perfil.error) return mal(new Error("Facebook no entregó el perfil"));
            try { ok(cuentaDeFacebook(perfil)); } catch (e) { mal(e); }
          });
        }, { scope: "public_profile,email" });
      }).catch(mal);
    });
  }

  /* ---------- verificación del correo ---------- */
  function estadoVerificacion() {
    var s = sesion();
    if (!s) return "invitado";
    if (s.origen === "google" || s.origen === "facebook") return "verificado";  // la cuenta ya viene verificada
    if (s.verificado) return "verificado";
    return "pendiente";
  }

  /* Pide el correo de confirmación a la nube. Sin conexión no es posible
     verificar: no se simula. */
  async function verificarCorreo(clave) {
    var s = sesion();
    if (!s || !s.correo) return { ok: false, mensaje: "Primero entra con tu correo." };
    if (s.origen === "google" || s.origen === "facebook") return { ok: true, yaVerificado: true };
    if (!hayConfig()) return { ok: false, mensaje: "La verificación por correo necesita el servicio en línea." };
    try {
      var r = await pedir("/auth/v1/signup", { email: s.correo, password: clave || "" });
      if (r.ok) return { ok: true, mensaje: "Te enviamos un correo de confirmación. Ábrelo y vuelve a entrar." };
      if (r.estado === 422 || r.estado === 400) return { ok: false, mensaje: mensajeDe(r.datos) };
      ultimoEstadoNube = "disponible";
      return { ok: false, mensaje: mensajeDe(r.datos) };
    } catch (e) {
      ultimoEstadoNube = "sin conexion";
      return { ok: false, mensaje: "No hay conexión con el servicio de verificación. Inténtalo cuando haya internet." };
    }
  }

  /* ---------- sesión ---------- */
  function sesion() { return leer(CLAVE_SESION, null); }
  function actual() { return sesion() || invitado(); }
  function esInvitado() { return !sesion(); }

  function fijarSesion(s) {
    guardar(CLAVE_SESION, s);
    fusionarInvitado(s.id);
    return s;
  }

  function salir() { borrar(CLAVE_SESION); return true; }

  /* ---------- puntos ---------- */
  function listaIntentos(id) {
    var d = leer(CLAVE_PUNTOS + (id || actual().id), null);
    return d && d.intentos ? d.intentos : [];
  }

  function resumenDe(id) {
    var intentos = listaIntentos(id);
    var r = { puntos: 0, intentos: intentos.length, mejor: 0, porPrueba: {}, ultimos: intentos.slice(0, 10) };
    intentos.forEach(function (i) {
      r.puntos += Number(i.puntos || 0);
      if (Number(i.puntaje || 0) > r.mejor) r.mejor = Number(i.puntaje || 0);
      var p = r.porPrueba[i.prueba] = r.porPrueba[i.prueba] || { puntos: 0, intentos: 0, mejor: 0 };
      p.puntos += Number(i.puntos || 0);
      p.intentos++;
      if (Number(i.puntaje || 0) > p.mejor) p.mejor = Number(i.puntaje || 0);
    });
    return r;
  }

  function puntos(id) { return resumenDe(id); }

  /* Guarda un intento terminado y devuelve cuántos puntos sumó. */
  function registrarIntento(datos) {
    var id = actual().id;
    var intentos = listaIntentos(id);
    var total = Number(datos.total || 0);
    var aciertos = Number(datos.aciertos || 0);
    var registro = {
      prueba: datos.prueba || "",
      grado: datos.grado || null,
      aciertos: aciertos,
      total: total,
      puntaje: total ? Math.round(aciertos * 100 / total) : 0,
      puntos: aciertos,                       // 1 punto por respuesta correcta
      segundos: Number(datos.segundos || 0),
      fecha: new Date().toISOString()
    };
    intentos.unshift(registro);
    guardar(CLAVE_PUNTOS + id, { intentos: intentos.slice(0, 60) });
    return { intento: registro, resumen: resumenDe(id) };
  }

  function borrarPuntos(id) { borrar(CLAVE_PUNTOS + (id || actual().id)); }

  /* Al entrar a una cuenta se heredan los puntos hechos como invitado. */
  function fusionarInvitado(idDestino) {
    if (!idDestino || idDestino === ID_INVITADO) return;
    var delInvitado = listaIntentos(ID_INVITADO);
    if (!delInvitado.length) return;
    var propios = listaIntentos(idDestino);
    if (propios.length) { borrar(CLAVE_PUNTOS + ID_INVITADO); return; }
    guardar(CLAVE_PUNTOS + idDestino, { intentos: delInvitado, heredado: true });
    borrar(CLAVE_PUNTOS + ID_INVITADO);
  }

  /* ---------- API pública ---------- */
  async function entrar(correo, clave) {
    if (!normalizar(correo)) return { ok: false, mensaje: "Escribe tu correo." };
    if (String(clave || "").length < 6) return { ok: false, mensaje: "La clave debe tener al menos 6 caracteres." };
    var nube = null;
    if (hayConfig()) {
      try { nube = await entrarNube(correo, clave); } catch (e) { ultimoEstadoNube = "sin conexion"; nube = null; }
    }
    if (nube && nube.ok) { fijarSesion(nube.sesion); return { ok: true, sesion: nube.sesion, origen: "nube" }; }
    var local = await entrarLocal(correo, clave);
    if (local.ok) { fijarSesion(local.sesion); return { ok: true, sesion: local.sesion, origen: "local" }; }
    if (nube && !nube.sinConexion) return { ok: false, mensaje: nube.mensaje };
    return { ok: false, mensaje: local.mensaje };
  }

  async function registrar(correo, clave, nombre) {
    if (!normalizar(correo) || normalizar(correo).indexOf("@") === -1) return { ok: false, mensaje: "Escribe un correo válido." };
    if (String(clave || "").length < 6) return { ok: false, mensaje: "La clave debe tener al menos 6 caracteres." };
    if (hayConfig()) {
      try {
        var nube = await registrarNube(correo, clave, nombre);
        if (nube.ok && nube.sesion) { fijarSesion(nube.sesion); return { ok: true, sesion: nube.sesion, origen: "nube" }; }
        if (nube.ok && nube.requiereConfirmacion) {
          return { ok: true, requiereConfirmacion: true,
            mensaje: "Cuenta creada. Revisa tu correo para confirmarla y luego entra con tu clave." };
        }
        if (!nube.sinConexion) return { ok: false, mensaje: nube.mensaje };
      } catch (e) { /* sin red: se crea la cuenta en el dispositivo */ }
    }
    var local = await registrarLocal(correo, clave, nombre);
    if (local.ok) { fijarSesion(local.sesion); return { ok: true, sesion: local.sesion, origen: "local" }; }
    return local;
  }

  return {
    actual: actual,
    sesion: sesion,
    esInvitado: esInvitado,
    entrar: entrar,
    registrar: registrar,
    puntos: puntos,
    registrarIntento: registrarIntento,
    borrarPuntos: borrarPuntos,
    estadoNube: estadoNube,
    pintarBotonGoogle: pintarBotonGoogle,
    facebookDisponible: facebookDisponible,
    entrarConFacebook: entrarConFacebook,
    estadoVerificacion: estadoVerificacion,
    verificarCorreo: verificarCorreo,
    googleDisponible: googleDisponible,
    datosDelToken: datosDelToken,
    salir: salir,
    hayConfig: hayConfig,
    ID_INVITADO: ID_INVITADO
  };
})();
