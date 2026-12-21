/* Simulacro Saber 11 — app para estudiantes.
   Sin dependencias externas: lee el banco semilla incluido y las imágenes del
   propio paquete. Guarda el avance en localStorage. */
(function () {
  "use strict";

  var BANCO = (window.SABER11_BANCO_SEED && window.SABER11_BANCO_SEED.situaciones) || [];
  var TAX = window.SABER11_TAXONOMIA || { pruebas: [] };
  var CLAVE_ESTADO = "simulacro.estado.v1";
  /* La prueba oficial que arma la app: 3 preguntas de cada área. */
  var AREAS_PRUEBA = ["matematicas", "lectura_critica", "sociales_ciudadanas", "ciencias_naturales", "ingles"];
  var POR_AREA_PRUEBA = 3;
  var CLAVE_HECHAS = "simulacro.hechas.";
  var CLAVE_GRADO = "simulacro.grado";
  var CLAVE_REPORTES = "simulacro.reportes.";
  var CORREO_REPORTES = "desarrolloiovt@gmail.com";
  var VERSION_APP = "1.27.0";
  var MOTIVOS_REPORTE = [
    "La respuesta correcta no parece serlo",
    "El enunciado no se entiende o le falta información",
    "Falta una imagen, tabla o gráfica",
    "Error de ortografía, de cálculo o de redacción",
    "La explicación no coincide con la respuesta",
    "Otra cosa"
  ];   // + id de la cuenta que inició sesión
  var CLAVE_HISTORIAL = "simulacro.historial.v1";

  var NOMBRE_PRUEBA = {
    matematicas: "Matemáticas", lectura_critica: "Lectura Crítica",
    sociales_ciudadanas: "Sociales y Ciudadanas", ciencias_naturales: "Ciencias Naturales", ingles: "Inglés"
  };
  var PREFIJO_GRADO = { 5: "quinto", 6: "sexto", 7: "séptimo", 8: "octavo", 9: "noveno", 10: "décimo", 11: "once" };

  var C = window.Saber11Cuenta || null;
  var PUB = window.Saber11Anuncios || null;
  var ENE = window.Saber11Energia || null;
  var estado = { intento: null, revision: null };

  /* ---------- utilidades ---------- */
  function $(sel, raiz) { return (raiz || document).querySelector(sel); }
  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* Fracciones: \frac{a}{b} se dibuja con numerador sobre la línea y denominador debajo. */
  function mat(htmlEscapado) {
    var s = String(htmlEscapado == null ? "" : htmlEscapado);
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, function (_, a, b) {
      return '<span class="frac"><span class="fnum">' + a + '</span><span class="fden">' + b + "</span></span>";
    });
    s = s.replace(/\^\{([^{}]{1,40})\}/g, "<sup>$1</sup>");
    s = s.replace(/\^\(([^()]{1,60})\)/g, "<sup>$1</sup>");
    s = s.replace(/\^([A-Za-z0-9]{1,2})(?![\w])/g, "<sup>$1</sup>");
    return s;
  }

  function taxDe(prueba) {
    for (var i = 0; i < (TAX.pruebas || []).length; i++) if (TAX.pruebas[i].id === prueba) return TAX.pruebas[i];
    return { competencias: [], categorias: [], contextos: [] };
  }
  function nombreEn(lista, id) {
    for (var i = 0; i < (lista || []).length; i++) if (lista[i].id === id) return lista[i].nombre || lista[i].id;
    return id || "";
  }
  function nombreCompetencia(prueba, id) { return nombreEn(taxDe(prueba).competencias, id); }
  function nombreCategoria(prueba, id) { return nombreEn(taxDe(prueba).categorias, id); }
  function nombreContexto(prueba, id) { return nombreEn(taxDe(prueba).contextos, id); }
  function leer(clave, porDefecto) {
    try { var s = localStorage.getItem(clave); return s ? JSON.parse(s) : porDefecto; } catch (e) { return porDefecto; }
  }
  function guardar(clave, valor) { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {} }
  function borrar(clave) { try { localStorage.removeItem(clave); } catch (e) {} }
  function barajar(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function mmss(seg) {
    var m = Math.floor(seg / 60), s = seg % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function mdATabla(md) {
    var filas = String(md || "").trim().split("\n").filter(function (f) { return f.trim(); });
    if (!filas.length) return "";
    var celdas = filas.map(function (f) {
      return f.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map(function (c) { return c.trim(); });
    });
    var esSep = function (f) { return /^[\s|:-]+$/.test(f); };
    var html = "<table>";
    celdas.forEach(function (fila, i) {
      if (esSep(filas[i])) return;
      var etiqueta = i === 0 ? "th" : "td";
      html += "<tr>" + fila.map(function (c) { return "<" + etiqueta + ">" + esc(c) + "</" + etiqueta + ">"; }).join("") + "</tr>";
    });
    return html + "</table>";
  }

  /* ---------- disponibilidad del banco ---------- */
  /* ---------- registro de preguntas hechas por cuenta ---------- */
  function idCuentaActual() { return (C && C.actual && C.actual().id) || "invitado"; }

  function hechas() {
    var m = leer(CLAVE_HECHAS + idCuentaActual(), null);
    return m && typeof m === "object" ? m : {};
  }

  function claveItem(it) { return it.situacion.id + "|" + it.pregunta.id; }

  function marcarHechas(items) {
    var m = hechas(), ahora = new Date().toISOString();
    items.forEach(function (it) { m[claveItem(it)] = ahora; });
    guardar(CLAVE_HECHAS + idCuentaActual(), m);
  }

  function situacionPorId(id) {
    for (var i = 0; i < BANCO.length; i++) if (BANCO[i].id === id) return BANCO[i];
    return null;
  }

  /* Reinicia el registro de preguntas hechas. Se puede limitar a un área y a un grado. */
  function reiniciarHechas(prueba, grado) {
    var m = hechas(), cambio = false;
    Object.keys(m).forEach(function (k) {
      var s = situacionPorId(k.split("|")[0]);
      if (!s) return;
      if (prueba && s.prueba !== prueba) return;
      if (grado && Number(s.grado) !== Number(grado)) return;
      delete m[k]; cambio = true;
    });
    if (cambio) guardar(CLAVE_HECHAS + idCuentaActual(), m);
    return cambio;
  }

  function cuentaHechas(prueba, grado) {
    var m = hechas(), n = 0, total = 0;
    BANCO.forEach(function (s) {
      if (prueba && s.prueba !== prueba) return;
      if (grado && Number(s.grado) !== Number(grado)) return;
      (s.preguntas || []).forEach(function (p) {
        total++;
        if (m[s.id + "|" + p.id]) n++;
      });
    });
    return { hechas: n, total: total, restantes: total - n };
  }

  /* Grados que tienen al menos 3 preguntas en cada una de las cinco áreas. */
  function gradosDisponibles() {
    var grados = {};
    BANCO.forEach(function (s) {
      var g = Number(s.grado);
      if (!g) return;
      grados[g] = grados[g] || {};
      grados[g][s.prueba] = (grados[g][s.prueba] || 0) + (s.preguntas || []).length;
    });
    return Object.keys(grados).map(Number).filter(function (g) {
      return AREAS_PRUEBA.every(function (a) { return (grados[g][a] || 0) >= POR_AREA_PRUEBA; });
    }).sort(function (a, b) { return a - b; });
  }

  /* Arma la prueba: 3 preguntas de cada área, sin repetir las que la cuenta
     ya hizo. Si un área se agotó, se reinicia solo esa área. */
  function seleccionarPrueba(grado) {
    var m = hechas(), items = [], reiniciadas = [];
    AREAS_PRUEBA.forEach(function (prueba) {
      function bolsaLibre() {
        var bolsa = [];
        BANCO.forEach(function (s) {
          if (s.prueba !== prueba) return;
          if (grado && Number(s.grado) !== Number(grado)) return;
          (s.preguntas || []).forEach(function (p) {
            if (!m[s.id + "|" + p.id]) bolsa.push({ situacion: s, pregunta: p });
          });
        });
        return bolsa;
      }
      var bolsa = bolsaLibre();
      if (bolsa.length < POR_AREA_PRUEBA) {
        /* Se agotó esa área en ese grado: se reinicia solo ese registro. */
        reiniciarHechas(prueba, grado);
        m = hechas();
        bolsa = bolsaLibre();
        reiniciadas.push(NOMBRE_PRUEBA[prueba] || prueba);
      }
      barajar(bolsa).slice(0, POR_AREA_PRUEBA).forEach(function (it) { items.push(it); });
    });
    return { items: items, reiniciadas: reiniciadas };
  }

  function nombrePrueba(p) {
    return p === "mixta" ? "Prueba completa" : (NOMBRE_PRUEBA[p] || p);
  }


  /* ---------- reportes de preguntas mal planteadas ---------- */
  function listaReportes() {
    var r = leer(CLAVE_REPORTES + idCuentaActual(), null);
    return r && r.length ? r : [];
  }

  function guardarReporte(rep) {
    var lista = listaReportes();
    lista.unshift(rep);
    guardar(CLAVE_REPORTES + idCuentaActual(), lista.slice(0, 50));
  }

  /* ---------- envío a la base de datos (Supabase) ---------- */
  var CLAVE_PENDIENTES = "simulacro.reportes.pendientes.";

  function pendientes() {
    var p = leer(CLAVE_PENDIENTES + idCuentaActual(), null);
    return p && p.length ? p : [];
  }

  function guardarPendientes(lista) {
    guardar(CLAVE_PENDIENTES + idCuentaActual(), (lista || []).slice(0, 50));
  }

  function filaReporte(rep) {
    return {
      situacion_id: rep.situacion,
      pregunta_id: rep.pregunta,
      area: rep.area || null,
      grado: rep.grado || null,
      motivo: rep.motivo,
      comentario: rep.comentario || null,
      cuenta: C ? (C.esInvitado() ? "invitado" : (C.actual().correo || C.actual().nombre)) : "invitado",
      version: VERSION_APP
    };
  }

  /* Sube un reporte a la tabla public.reportes. Lanza error si no hay nube. */
  async function subirReporte(fila) {
    var CFG = window.SABER11_SUPABASE;
    if (!CFG || !CFG.url || !CFG.publishableKey) throw new Error("sin configuración de nube");
    var cuerpo = {};
    Object.keys(fila).forEach(function (k) { if (k.charAt(0) !== "_") cuerpo[k] = fila[k]; });
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 7000);
    try {
      var r = await fetch(CFG.url + "/rest/v1/reportes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": CFG.publishableKey,
          "Authorization": "Bearer " + CFG.publishableKey,
          "Prefer": "return=minimal"
        },
        body: JSON.stringify(cuerpo),
        signal: ctl ? ctl.signal : undefined
      });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return true;
    } finally { clearTimeout(t); }
  }

  /* Manda los reportes que quedaron esperando conexión. */
  async function reintentarReportes() {
    var cola = pendientes();
    if (!cola.length) return 0;
    var quedan = [], enviados = 0;
    for (var i = 0; i < cola.length; i++) {
      try { await subirReporte(cola[i]); enviados++; }
      catch (e) { quedan.push(cola[i]); }
    }
    guardarPendientes(quedan);
    return enviados;
  }

  function textoReporte(datos) {
    var p = datos.pregunta, s = datos.situacion;
    var lineas = [
      "Reporte de pregunta · Simulacro Saber 11",
      "",
      "Área: " + (NOMBRE_PRUEBA[s.prueba] || s.prueba) + " · Grado " + (s.grado || "?"),
      "Situación: " + s.id + " — " + (s.titulo || ""),
      "Pregunta: " + (p.id || "?") + " (clave del banco: " + ((p.clave || "?").trim()) + ")",
      "Motivo: " + (datos.motivo || "(sin elegir)"),
      datos.comentario ? "Comentario: " + datos.comentario : "Comentario: (ninguno)",
      "",
      "Enunciado: " + (p.enunciado || ""),
      ""
    ];
    var ops = p.opciones || {};
    Object.keys(ops).sort().forEach(function (l) {
      if (String(ops[l] || "").trim()) lineas.push(l + ". " + ops[l]);
    });
    lineas.push("");
    lineas.push("Fecha: " + new Date().toLocaleString("es-CO"));
    lineas.push("Cuenta: " + (C ? (C.esInvitado() ? "invitado" : (C.actual().correo || C.actual().nombre)) : "invitado"));
    if (datos.numero) lineas.push("Pregunta " + datos.numero + " de la prueba");
    return lineas.join("\n");
  }

  /* Panel para reportar, dentro de la tarjeta de la pregunta. */
  function panelReporte(datos) {
    var viejo = $("#panel-reporte");
    if (viejo) { viejo.remove(); return; }
    var html = ['<div class="reporte" id="panel-reporte">'];
    html.push('<h3>Reportar un problema con esta pregunta</h3>');
    html.push('<p class="ayuda">Cuéntanos qué está mal y lo corregimos.</p>');
    MOTIVOS_REPORTE.forEach(function (m, i) {
      html.push('<label class="reporte-op"><input type="radio" name="rep-motivo" value="' + esc(m) + '"' +
        (i === 0 ? " checked" : "") + '> ' + esc(m) + "</label>");
    });
    html.push('<label class="campo" for="rep-comentario">Comentario (opcional)</label>');
    html.push('<textarea id="rep-comentario" rows="2" placeholder="Explica brevemente el problema"></textarea>');
    html.push('<div class="fila"><button class="boton" id="rep-enviar" type="button">Enviar reporte</button>' +
      '<button class="boton suave" id="rep-cancelar" type="button">Cancelar</button></div>');
    html.push('<p class="aviso-cuenta" id="rep-mensaje"></p>');
    html.push("</div>");

    var contenedor = $("#zona-reporte");
    if (!contenedor) return;
    contenedor.innerHTML = html.join("");

    $("#rep-cancelar").addEventListener("click", function () { contenedor.innerHTML = ""; });
    $("#rep-enviar").addEventListener("click", function () {
      var sel = document.querySelector('input[name="rep-motivo"]:checked');
      var rep = {
        id: Date.now() + "-" + Math.random().toString(36).slice(2, 8),
        situacion: datos.situacion.id, pregunta: datos.pregunta.id,
        area: datos.situacion.prueba, grado: datos.situacion.grado,
        motivo: sel ? sel.value : "",
        comentario: ($("#rep-comentario") || {}).value || "",
        fecha: new Date().toISOString()
      };
      guardarReporte(rep);
      var fila = filaReporte(rep);
      fila._id = rep.id;   // solo para la cola, no se envía a la base
      var texto = textoReporte({ situacion: datos.situacion, pregunta: datos.pregunta,
        motivo: rep.motivo, comentario: rep.comentario, numero: rep.numero });
      var cuerpo = encodeURIComponent(texto.slice(0, 1800));
      var asunto = encodeURIComponent("Reporte de pregunta · " + (NOMBRE_PRUEBA[datos.situacion.prueba] || "") +
        " · " + datos.situacion.id);

      /* Primero intenta guardarlo en la base de datos; si no hay conexión,
         queda en cola y se reenvía la próxima vez que se abra la app. */
      var cola = pendientes(); cola.push(fila); guardarPendientes(cola);
      subirReporte(fila).then(function () {
        guardarPendientes(pendientes().filter(function (x) { return x._id !== fila._id; }));
        var m = $("#rep-estado");
        if (m) { m.textContent = "Guardado en la base de datos. ¡Gracias!"; m.className = "aviso-cuenta ok"; }
        var caja = $("#rep-correo"); if (caja) caja.style.display = "none";
      }).catch(function () {
        var m = $("#rep-estado");
        if (m) { m.textContent = "Guardado aquí; se enviará a la base de datos cuando haya conexión."; m.className = "aviso-cuenta"; }
      });

      contenedor.innerHTML =
        '<div class="reporte" id="panel-reporte"><h3>Reporte enviado</h3>' +
        '<p class="aviso-cuenta" id="rep-estado">Enviando…</p>' +
        '<div class="fila" id="rep-correo"><a class="boton secundario" href="mailto:' + CORREO_REPORTES + '?subject=' + asunto + '&body=' + cuerpo + '">Prefiero mandarlo por correo</a>' +
        '<button class="boton suave" id="rep-copiar" type="button">Copiar</button></div>' +
        '<p class="aviso-cuenta ok" id="rep-mensaje"></p>' +
        '<div class="fila"><button class="boton suave" id="rep-cerrar" type="button">Cerrar</button></div></div>';
      $("#rep-cerrar").addEventListener("click", function () { contenedor.innerHTML = ""; });
      $("#rep-copiar").addEventListener("click", function () {
        var m = $("#rep-mensaje");
        try {
          navigator.clipboard.writeText(texto);
          if (m) m.textContent = "Copiado. Pégalo en un correo a " + CORREO_REPORTES;
        } catch (e) {
          if (m) m.textContent = "No se pudo copiar: " + texto.slice(0, 120);
        }
      });
    });
  }

  /* Botón de reportar reutilizable (se usa en la pregunta y en la revisión). */
  function botonReporte(idx) {
    return '<p class="reporte-btn"><button class="enlace" type="button" data-reportar="' + idx +
      '">¿Problema con esta pregunta? Repórtala</button></p>';
  }

  /* items: [{situacion, pregunta, numero}] en el orden en que se pintaron los botones. */
  function engancharReportes(items) {
    document.querySelectorAll("[data-reportar]").forEach(function (b) {
      var d = items[Number(b.getAttribute("data-reportar"))];
      if (!d) return;
      b.addEventListener("click", function () { panelReporte(d); });
    });
  }

  /* ---------- arranque / inicio ---------- */

  /* ---------- cuenta y puntos ---------- */
  function nombreCuenta() { return C ? C.actual().nombre : "Invitado"; }

  /* ¿Quién puede mostrar un anuncio con recompensa?
     "app"    → el APK (AdMob, cuando esté configurado)
     "web"    → un proveedor web con recompensa (hoy no hay)
     "prueba" → solo en el equipo local, para probar el flujo
     null     → no hay anuncios disponibles */
  function proveedorAnuncio() {
    if (window.AppSaber11 && window.AppSaber11.postMessage) return "app";
    if (PUB && PUB.recompensaDisponible && PUB.recompensaDisponible()) return "web";
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return "prueba";
    return null;
  }

  /* Muestra el anuncio (o el de prueba) y, si se ve completo, devuelve 1 energía. */
  function verAnuncioParaEnergia(iniciar) {
    var prov = proveedorAnuncio();
    var cont = document.createElement("div");
    cont.className = "anuncio-recarga";

    function cerrar() { if (cont.parentElement) cont.remove(); }

    function entregar() {
      ENE.recuperar(1);
      refrescarChipEnergia();
      cont.innerHTML = '<div class="anuncio-caja-anuncio"><h3>¡Listo!</h3>' +
        '<p class="ayuda">Recuperaste <b>1 ⚡</b>. Ya tienes ' + ENE.estado().valor + " de " + ENE.estado().max + ".</p>" +
        '<div class="fila"><button class="boton" id="anuncio-seguir">Continuar</button></div></div>';
      $("#anuncio-seguir").addEventListener("click", function () {
        cerrar();
        refrescarChipEnergia();
        vistaInicio();
      });
    }

    if (prov === "app") {
      window.Saber11AlTerminarAnuncio = function (visto) {
        window.Saber11AlTerminarAnuncio = null;
        if (visto) entregar();
        else {
          cont.innerHTML = '<div class="anuncio-caja-anuncio"><p class="ayuda">No se completó el anuncio, así que no se sumó la energía.</p>' +
            '<div class="fila"><button class="boton suave" id="anuncio-cerrar">Cerrar</button></div></div>';
          $("#anuncio-cerrar").addEventListener("click", cerrar);
        }
      };
      try { window.AppSaber11.postMessage("anuncio"); } catch (e) { window.Saber11AlTerminarAnuncio(false); }
      document.body.appendChild(cont);
      cont.innerHTML = '<div class="anuncio-caja-anuncio"><p class="ayuda">Cargando el anuncio…</p></div>';
      return;
    }

    if (prov === "web") {
      PUB.pedirRecompensa(function (visto) { if (visto) entregar(); else cerrar(); });
      return;
    }

    if (prov === "prueba") {
      /* Anuncio de prueba: cuenta atrás de 5 segundos y suma la energía. */
      var quedan = 5;
      cont.innerHTML = '<div class="anuncio-caja-anuncio">' +
        '<div class="anuncio-etiqueta">Anuncio de prueba (solo en este equipo)</div>' +
        '<div class="anuncio-relleno">Anuncio simulado</div>' +
        '<p class="ayuda">Puedes continuar en <b id="anuncio-cuenta">' + quedan + "</b> s…</p>" +
        '<div class="fila"><button class="boton suave" id="anuncio-cancelar">Cancelar</button></div></div>';
      document.body.appendChild(cont);
      $("#anuncio-cancelar").addEventListener("click", function () { clearInterval(tics); cerrar(); });
      var tics = setInterval(function () {
        quedan--;
        var n = $("#anuncio-cuenta");
        if (n) n.textContent = quedan;
        if (quedan <= 0) { clearInterval(tics); entregar(); }
      }, 1000);
      return;
    }

    /* Sin proveedor: se explica y se ofrece la práctica libre. */
    cont.innerHTML = '<div class="anuncio-caja-anuncio"><h3>Todavía no hay anuncios</h3>' +
      '<p class="ayuda">Cuando estén activos, podrás recuperar 1 ⚡ viendo un anuncio. Mientras tanto puedes practicar sin puntos.</p>' +
      '<div class="fila"><button class="boton suave" id="anuncio-cerrar">Entendido</button></div></div>';
    document.body.appendChild(cont);
    $("#anuncio-cerrar").addEventListener("click", cerrar);
  }

  function energiaActual() { return ENE ? ENE.estado() : { valor: 5, max: 5, sinEnergia: false, esperaMs: 0, practicaLibre: true }; }

  function refrescarChipEnergia() {
    var b = $("#btn-energia");
    if (!b) return;
    var e = energiaActual();
    b.textContent = "⚡ " + e.valor;
    b.classList.toggle("vacia", e.sinEnergia);
    b.title = e.sinEnergia ? "Sin energía: vuelve en " + ENE.textoEspera(e.esperaMs) : "Energías de práctica";
  }

  function refrescarBotonCuenta() {
    var b = $("#btn-cuenta");
    if (!b) return;
    if (C && !C.esInvitado()) { b.textContent = C.actual().nombre + " · " + C.puntos().puntos + " pts"; b.classList.add("activo"); }
    else { b.textContent = "Entrar"; b.classList.remove("activo"); }
  }

  function panelPuntos(id) {
    var r = C.puntos(id);
    var html = ['<div class="tarjeta"><h3>Mis puntos</h3>'];
    html.push('<div class="metricas">');
    html.push('<div class="metrica"><b>' + r.puntos + '</b><span>puntos</span></div>');
    html.push('<div class="metrica"><b>' + r.intentos + '</b><span>simulacros</span></div>');
    html.push('<div class="metrica"><b>' + r.mejor + '%</b><span>mejor puntaje</span></div>');
    html.push("</div>");
    html.push('<p class="ayuda">Cada respuesta correcta suma un punto. Los puntos se guardan en este dispositivo y quedan ligados a la cuenta.</p>');
    var areas = Object.keys(r.porPrueba);
    if (areas.length) {
      html.push('<div class="tabla"><table><thead><tr><th>Área</th><th>Puntos</th><th>Simulacros</th><th>Mejor</th></tr></thead><tbody>');
      areas.forEach(function (a) {
        var d = r.porPrueba[a];
        html.push("<tr><td>" + esc(a) + '</td><td class="num">' + d.puntos + '</td><td class="num">' + d.intentos +
          '</td><td class="num">' + d.mejor + "%</td></tr>");
      });
      html.push("</tbody></table></div>");
    }
    if (r.ultimos.length) {
      html.push("<h3>Últimos intentos</h3>");
      r.ultimos.slice(0, 6).forEach(function (i) {
        var f = new Date(i.fecha);
        html.push('<div class="barra-comp"><span class="nombre">' + esc(i.prueba) +
          (i.grado ? " · " + esc(i.grado) + "°" : "") + " · " +
          esc(f.toLocaleDateString("es-CO", { day: "2-digit", month: "short" })) +
          '</span><b>' + i.aciertos + "/" + i.total + " · +" + i.puntos + " pts</b></div>");
      });
    }
    var rep = listaReportes();
    var enCola = pendientes().length;
    if (rep.length) {
      html.push('<p class="ayuda">Reportes enviados: <b>' + rep.length + "</b>" +
        (enCola ? " · " + enCola + " esperando conexión para subir a la base" : "") + ".</p>");
      if (enCola) html.push('<div class="fila"><button class="boton suave" id="btn-reintentar-reportes">Reintentar envío</button></div>');
    }
    var hecho = cuentaHechas();
    if (hecho.hechas) {
      html.push('<p class="ayuda">Preguntas distintas que llevas hechas: <b>' + hecho.hechas + "</b> de " + hecho.total +
        ". La prueba las evita para que no repitas.</p>");
      html.push('<div class="fila"><button class="boton suave" id="btn-reiniciar-hechas">Reiniciar mis preguntas hechas</button></div>');
    }
    html.push('<div class="fila"><button class="boton suave" id="btn-borrar-puntos">Borrar mis puntos</button></div>');
    html.push("</div>");
    return html.join("");
  }

  function vistaCuenta() {
    var html = ['<div class="tarjeta"><h2>Mi cuenta</h2>'];
    if (!C) { html.push('<p class="ayuda">No se cargó el módulo de cuentas.</p></div>'); $("#vista").innerHTML = html.join(""); return; }
    if (C.esInvitado()) {
      html.push('<p class="ayuda">Entra para que tus puntos queden a tu nombre.</p>');
      html.push('<div class="g-boton" id="g-boton"></div>');
      if (C.facebookDisponible && C.facebookDisponible()) {
        html.push('<div class="fila"><button class="boton fb" id="c-facebook">Entrar con Facebook</button></div>');
      }
      html.push('<p class="separador"><span>o con tu correo</span></p>');
      html.push('<label class="campo" for="c-correo">Correo</label><input id="c-correo" type="email" autocomplete="username" placeholder="nombre@correo.com">');
      html.push('<label class="campo" for="c-clave">Clave (mínimo 6 caracteres)</label><input id="c-clave" type="password" autocomplete="current-password">');
      html.push('<label class="campo" for="c-nombre">Nombre (solo al crear la cuenta)</label><input id="c-nombre" type="text" placeholder="Nombre y apellido">');
      html.push('<div class="fila"><button class="boton" id="c-entrar">Entrar</button>');
      html.push('<button class="boton secundario" id="c-crear">Crear cuenta</button></div>');
      html.push('<p class="aviso-cuenta" id="c-mensaje"></p>');
    } else {
      var s = C.actual();
      html.push('<div class="barra-comp"><span class="nombre">' + esc(s.nombre) + '</span><b>' + esc(s.correo || "—") + "</b></div>");
      var leyenda = s.origen === "nube"
        ? "Cuenta en la nube: tus puntos se conservan si cambias de equipo."
        : s.origen === "google"
          ? "Cuenta de Google: tus puntos quedan ligados a esta cuenta en este dispositivo."
          : "Cuenta de este dispositivo: los puntos se guardan aquí.";
      html.push('<p class="ayuda">' + leyenda + "</p>");
      var estado = C.estadoVerificacion ? C.estadoVerificacion() : "";
      var sello = estado === "verificado"
        ? '<span class="chip ok-correo">correo verificado</span>'
        : '<span class="chip pendiente-correo">correo sin verificar</span>';
      html.push('<div class="chips">' + sello + "</div>");
      html.push('<div class="fila"><button class="boton secundario" id="c-salir">Cerrar sesión</button></div>');
      html.push('<p class="aviso-cuenta" id="c-mensaje"></p>');
      if (estado === "pendiente") {
        html.push('<p class="ayuda">La verificación envía un correo de confirmación a ' + esc(s.correo) +
          ". Mientras el servicio en línea no esté disponible, la cuenta funciona solo en este dispositivo.</p>");
        html.push('<label class="campo" for="v-clave">Tu clave, para confirmar</label><input id="v-clave" type="password">');
        html.push('<div class="fila"><button class="boton secundario" id="c-verificar">Verificar mi correo</button></div>');
      }
    }
    html.push("</div>");
    if (C.esInvitado()) html.push(panelPuntos(C.ID_INVITADO)); else html.push(panelPuntos());
    html.push('<div class="fila"><button class="boton suave" id="c-volver">Volver al inicio</button></div>');
    $("#vista").innerHTML = html.join("");

    var cajaGoogle = $("#g-boton");
    if (cajaGoogle && C.pintarBotonGoogle) {
      C.pintarBotonGoogle(cajaGoogle, function (cuenta, error) {
        if (cuenta) { refrescarBotonCuenta(); vistaCuenta(); return; }
        var m = $("#c-mensaje");
        if (m) { m.textContent = error || "No se pudo entrar con Google."; m.className = "aviso-cuenta error"; }
      });
    }

    var bFb = $("#c-facebook");
    if (bFb) bFb.addEventListener("click", async function () {
      bFb.disabled = true;
      var m = $("#c-mensaje");
      if (m) { m.textContent = "Conectando con Facebook…"; m.className = "aviso-cuenta"; }
      try {
        var cuenta = await C.entrarConFacebook();
        if (cuenta) { refrescarBotonCuenta(); vistaCuenta(); return; }
      } catch (e) {
        if (m) { m.textContent = e.message || "No se pudo entrar con Facebook."; m.className = "aviso-cuenta error"; }
      }
      bFb.disabled = false;
    });

    function aviso(texto, tipo) {
      var m = $("#c-mensaje");
      if (!m) return;
      m.textContent = texto || "";
      m.className = "aviso-cuenta " + (tipo || "");
    }
    function datos() {
      return {
        correo: ($("#c-correo") || {}).value || "",
        clave: ($("#c-clave") || {}).value || "",
        nombre: ($("#c-nombre") || {}).value || ""
      };
    }
    var bEntrar = $("#c-entrar"), bCrear = $("#c-crear");
    if (bEntrar) bEntrar.addEventListener("click", async function () {
      var d = datos();
      bEntrar.disabled = true; aviso("Comprobando…");
      var r = await C.entrar(d.correo, d.clave);
      bEntrar.disabled = false;
      if (!r.ok) { aviso(r.mensaje, "error"); return; }
      refrescarBotonCuenta();
    refrescarChipEnergia(); vistaCuenta();
    });
    if (bCrear) bCrear.addEventListener("click", async function () {
      var d = datos();
      bCrear.disabled = true; aviso("Creando la cuenta…");
      var r = await C.registrar(d.correo, d.clave, d.nombre || d.correo);
      bCrear.disabled = false;
      if (!r.ok) { aviso(r.mensaje, "error"); return; }
      if (r.requiereConfirmacion) { aviso(r.mensaje, "ok"); return; }
      refrescarBotonCuenta();
    refrescarChipEnergia(); vistaCuenta();
    });
    var bVerificar = $("#c-verificar");
    if (bVerificar) bVerificar.addEventListener("click", async function () {
      var m = $("#c-mensaje");
      var clave = ($("#v-clave") || {}).value || "";
      if (String(clave).length < 6) { if (m) { m.textContent = "Escribe tu clave para confirmar."; m.className = "aviso-cuenta error"; } return; }
      bVerificar.disabled = true;
      if (m) { m.textContent = "Enviando la solicitud…"; m.className = "aviso-cuenta"; }
      var r = await C.verificarCorreo(clave);
      bVerificar.disabled = false;
      if (m) { m.textContent = r.mensaje || (r.ok ? "Solicitud enviada." : "No se pudo verificar."); m.className = "aviso-cuenta " + (r.ok ? "ok" : "error"); }
      if (r.ok && r.yaVerificado) vistaCuenta();
    });
    var bSalir = $("#c-salir");
    if (bSalir) bSalir.addEventListener("click", function () {
      C.salir(); refrescarBotonCuenta(); refrescarChipEnergia(); vistaCuenta();
    });
    var bBorrar = $("#btn-borrar-puntos");
    if (bBorrar) bBorrar.addEventListener("click", function () {
      if (!window.confirm("¿Borrar los puntos y el historial de esta cuenta?")) return;
      C.borrarPuntos(); vistaCuenta();
    });
    var bReintentar = $("#btn-reintentar-reportes");
    if (bReintentar) bReintentar.addEventListener("click", async function () {
      bReintentar.disabled = true;
      var n = await reintentarReportes();
      bReintentar.disabled = false;
      if (n) window.alert(n + " reporte(s) enviado(s) a la base de datos.");
      vistaCuenta();
    });
    var bReiniciar = $("#btn-reiniciar-hechas");
    if (bReiniciar) bReiniciar.addEventListener("click", function () {
      if (!window.confirm("¿Reiniciar el registro de preguntas hechas de esta cuenta? Volverán a salir en la prueba.")) return;
      reiniciarHechas(); vistaCuenta();
    });
    $("#c-volver").addEventListener("click", vistaInicio);
  }

  function vistaInicio() {
    var historial = leer(CLAVE_HISTORIAL, []);
    var res = C ? C.puntos() : null;
    var html = [];
    if (C) {
      html.push('<div class="tarjeta tarjeta-cuenta">');
      html.push('<div class="barra-comp"><span class="nombre">' +
        (C.esInvitado() ? "Estás practicando como invitado" : "Hola, " + esc(C.actual().nombre)) +
        "</span><b>" + (res ? res.puntos : 0) + " pts</b></div>");
      html.push('<p class="ayuda">' + (res && res.intentos
        ? res.intentos + (res.intentos === 1 ? " simulacro terminado" : " simulacros terminados") + " · mejor puntaje " + res.mejor + "%"
        : "Cada respuesta correcta suma un punto.") + "</p>");
      if (C.esInvitado()) {
        html.push('<div class="fila"><button class="boton secundario" id="btn-mi-cuenta">Entrar con Google o con correo</button></div>');
      } else {
        html.push('<div class="fila"><button class="boton secundario" id="btn-mi-cuenta">Mi cuenta y mis puntos</button>' +
          '<button class="boton suave" id="btn-salir-inicio">Cerrar sesión</button></div>');
      }
      html.push("</div>");
    }
    var gradosOk = gradosDisponibles();
    var gradoGuardado = Number(leer(CLAVE_GRADO, 0)) || 0;
    var gradoSel = gradosOk.indexOf(gradoGuardado) >= 0
      ? gradoGuardado
      : (gradosOk.indexOf(11) >= 0 ? 11 : gradosOk[gradosOk.length - 1]);
    var avance = cuentaHechas(null, gradoSel);
    html.push(
      '<div class="tarjeta tarjeta-prueba">',
      "<h2>La prueba Saber 11</h2>",
      '<p class="ayuda"><strong>' + (POR_AREA_PRUEBA * AREAS_PRUEBA.length) +
        " preguntas: " + POR_AREA_PRUEBA + " de cada área</strong> — " +
        AREAS_PRUEBA.map(function (p) { return esc(NOMBRE_PRUEBA[p]); }).join(", ") + ".</p>",
      '<label class="campo" for="sel-grado-prueba">¿En qué grado estás?</label>',
      '<select id="sel-grado-prueba">',
      gradosOk.map(function (g) {
        return '<option value="' + g + '"' + (g === gradoSel ? " selected" : "") + ">" + g + "° (" + (PREFIJO_GRADO[g] || g) + ")</option>";
      }).join(""),
      "</select>",
      '<p class="ayuda" id="avance-grado">La prueba sale solo con preguntas de tu grado. Llevas <b>' +
        avance.hechas + "</b> de " + avance.total + " preguntas de " + gradoSel + "°.</p>",
      '<div class="fila"><button class="boton" id="btn-prueba">Comenzar la prueba</button></div>',
      "</div>"
    );
    var en = energiaActual();
    html.push('<div class="tarjeta tarjeta-energia' + (en.sinEnergia ? " sin-energia" : "") + '">');
    html.push('<div class="barra-comp"><span class="nombre">Energía de práctica</span><b>' +
      en.valor + "/" + en.max + " ⚡</b></div>");
    html.push('<div class="energia-barra"><i style="width:' + Math.round(en.valor * 100 / en.max) + '%"></i></div>');
    if (en.sinEnergia) {
      html.push('<p class="ayuda">Te quedaste sin energías. Se recargan en <b>' + esc(ENE.textoEspera(en.esperaMs)) + "</b>.</p>");
    } else {
      html.push('<p class="ayuda">Cada respuesta incorrecta resta 1 energía. Con 24 h sin perder ninguna, vuelven las 5.</p>');
    }
    html.push("</div>");

    if (historial.length) {
      html.push('<div class="tarjeta"><h3>Tus últimos resultados</h3>');
      historial.slice(0, 5).forEach(function (h) {
        html.push('<div class="barra-comp"><span class="nombre">' + esc(h.prueba) +
          (h.grado ? " · " + esc(h.grado) + "°" : "") + " · " + esc(h.fecha) +
          '</span><b>' + h.aciertos + "/" + h.total + "</b></div>");
      });
      html.push('<div class="fila"><button class="boton suave" id="btn-borrar-historial">Borrar historial</button></div></div>');
    }
    $("#vista").innerHTML = html.join("");

    var miCuenta = $("#btn-mi-cuenta");
    if (miCuenta) miCuenta.addEventListener("click", vistaCuenta);
    var salirInicio = $("#btn-salir-inicio");
    if (salirInicio) salirInicio.addEventListener("click", function () {
      if (!window.confirm("¿Cerrar la sesión de " + (C.actual().correo || C.actual().nombre) + "?")) return;
      C.salir(); refrescarBotonCuenta(); refrescarChipEnergia(); vistaInicio();
    });
    function bloquearPorEnergia(iniciar) {
      var e = energiaActual();
      if (!e.sinEnergia) return false;
      var v = $("#vista");
      var aviso = document.createElement("div");
      aviso.className = "aviso-sin-energia";
      aviso.innerHTML = '<b>Sin energías.</b> Vuelven en ' + esc(ENE.textoEspera(e.esperaMs)) +
        '<div class="fila"><button class="boton" id="btn-anuncio">Ver un anuncio y recuperar 1 ⚡</button></div>' +
        (e.practicaLibre ? '<button class="enlace" id="btn-libre">practicar sin puntos</button>' : "");
      var previo = v.querySelector(".aviso-sin-energia");
      if (previo) previo.remove();
      v.insertBefore(aviso, v.firstChild);
      var libre = $("#btn-libre");
      if (libre) libre.addEventListener("click", function () { (iniciar || comenzarPrueba)(true); });
      var bAnuncio = $("#btn-anuncio");
      if (bAnuncio) bAnuncio.addEventListener("click", function () { verAnuncioParaEnergia(iniciar); });
      return true;
    }

    function comenzarPrueba(sinPuntos) {
      var sel = $("#sel-grado-prueba");
      var grado = sel ? Number(sel.value) : 0;
      if (!grado) { window.alert("Elige tu grado para armar la prueba."); return; }
      guardar(CLAVE_GRADO, grado);
      var armado = seleccionarPrueba(grado);
      if (armado.items.length < AREAS_PRUEBA.length) {
        window.alert("No hay preguntas suficientes de " + grado + "° para armar la prueba.");
        return;
      }
      if (armado.reiniciadas.length) {
        window.alert("Ya habías hecho todas las preguntas de " + grado + "° en " +
          armado.reiniciadas.join(", ") + ". Se reinició el registro de esa parte para que puedas seguir.");
      }
      estado.intento = {
        prueba: "mixta", grado: grado, items: armado.items, indice: 0, respuestas: {},
        inicio: Date.now(), segundos: 0, sinPuntos: !!sinPuntos
      };
      guardar(CLAVE_ESTADO, {
        prueba: "mixta", grado: grado, respuestas: {}, indice: 0,
        inicio: estado.intento.inicio, sinPuntos: !!sinPuntos,
        items: armado.items.map(function (it) { return { s: it.situacion.id, p: it.pregunta.id }; })
      });
      pintarPregunta();
    }

    var selGrado = $("#sel-grado-prueba");
    if (selGrado) selGrado.addEventListener("change", function () {
      var g = Number(selGrado.value);
      guardar(CLAVE_GRADO, g);
      var a = cuentaHechas(null, g);
      var p = $("#avance-grado");
      if (p) p.innerHTML = "La prueba sale solo con preguntas de tu grado. Llevas <b>" +
        a.hechas + "</b> de " + a.total + " preguntas de " + g + "°.";
    });
    var bPrueba = $("#btn-prueba");
    if (bPrueba) bPrueba.addEventListener("click", function () {
      if (bloquearPorEnergia(comenzarPrueba)) return;
      comenzarPrueba(false);
    });

    var borrarBtn = $("#btn-borrar-historial");
    if (borrarBtn) borrarBtn.addEventListener("click", function () {
      if (window.confirm("¿Borrar el historial de resultados?")) { borrar(CLAVE_HISTORIAL); vistaInicio(); }
    });
  }

  /* ---------- pregunta ---------- */
  function tarjetaSituacion(s) {
    var t = taxDe(s.prueba);
    var chips = [];
    if (t.contextos && t.contextos.length) chips.push('<span class="chip gris">' + esc(nombreContexto(s.prueba, s.tipo_contexto)) + "</span>");
    (s.representacion || []).forEach(function (r) { chips.push('<span class="chip gris">' + esc(r) + "</span>"); });
    var html = '<div class="tarjeta">';
    html += "<h3>" + esc(s.titulo || "Situación") + "</h3>";
    if (chips.length) html += '<div class="chips">' + chips.join("") + "</div>";
    html += '<div class="contexto">' + mat(esc(s.contexto || "")) + "</div>";
    if (s.recurso && s.recurso.tipo === "tabla" && s.recurso.contenido) {
      html += '<div class="tabla">' + mat(mdATabla(s.recurso.contenido)) + "</div>";
      if (s.recurso.pie) html += '<p class="ayuda">' + esc(s.recurso.pie) + "</p>";
    }
    if (s.imagen && s.imagen.datos) {
      html += '<figure><img src="' + esc(s.imagen.datos) + '" alt="' + esc(s.imagen.pie || "Imagen de la situación") +
        '" loading="lazy">' + (s.imagen.pie ? "<figcaption>" + esc(s.imagen.pie) + "</figcaption>" : "") + "</figure>";
    }
    return html + "</div>";
  }

  function bloqueImagen(p) {
    var im = p.imagen;
    if (!im || !im.datos) return "";
    return '<figure><img src="' + esc(im.datos) + '" alt="' + esc(im.pie || "Figura de la pregunta") + '" loading="lazy">' +
      (im.pie ? "<figcaption>" + esc(im.pie) + "</figcaption>" : "") + "</figure>";
  }

  function pintarPregunta() {
    var it = estado.intento;
    var item = it.items[it.indice];
    var s = item.situacion, p = item.pregunta;
    var total = it.items.length, num = it.indice + 1;
    var elegida = it.respuestas[it.indice];

    var html = [];
    var areaItem = it.prueba === "mixta" ? s.prueba : it.prueba;
    html.push('<div class="meta"><span>' + esc(NOMBRE_PRUEBA[areaItem] || areaItem) +
      (it.grado ? " · Grado " + it.grado : "") + "</span><span>Pregunta " + num + " de " + total + "</span></div>");
    html.push('<div class="progreso"><i style="width:' + Math.round((num - 1) * 100 / total) + '%"></i></div>');

    /* Publicidad: un bloque después de cada 4.ª pregunta, nunca encima de la
       pregunta ni del botón de avanzar. No interrumpe el simulacro. */
    if (PUB && PUB.tocaDespuesDe(num, total)) html.push(PUB.bloque());

    html.push(tarjetaSituacion(s));

    html.push('<div class="tarjeta">');
    html.push(bloqueImagen(p));
    html.push('<div class="enunciado">' + mat(esc(p.enunciado || "")) + "</div>");
    var letras = Object.keys((p.opciones || {})).sort();
    if (letras.length < 2) letras = ["A", "B", "C", "D"];
    var clave = (p.clave || "").trim();
    var respondida = !!elegida;
    letras.forEach(function (l) {
      var texto = (p.opciones || {})[l];
      if (!texto) return;
      var cls = "opcion";
      if (respondida) {
        if (l === clave) cls += " correcta";
        else if (l === elegida) cls += " incorrecta";
      }
      html.push('<button class="' + cls + '" data-opcion="' + l + '" aria-pressed="' + (elegida === l) + '"' +
        (respondida ? " disabled" : "") + '>' +
        '<span class="letra">' + l + '</span><span>' + mat(esc(texto)) + "</span></button>");
    });

    /* Retroalimentación inmediata: al responder se muestra la explicación de
       la respuesta correcta y ya no se puede cambiar la marca. */
    if (respondida) {
      var acerto = elegida === clave;
      html.push('<div class="retro-inmediata ' + (acerto ? "ok" : "error") + '">');
      if (acerto) {
        html.push('<div class="retro-titulo">Respuesta correcta</div>');
      } else {
        html.push('<div class="retro-titulo">Respuesta incorrecta</div>');
        html.push('<p class="retro-correcta">La respuesta correcta es <b>' + esc(clave) + "</b>: " +
          mat(esc((p.opciones || {})[clave] || "")) + "</p>");
        var dist = (p.distractores || {})[elegida];
        if (dist) html.push('<p class="retro-tuya"><b>Tu respuesta (' + esc(elegida) + "):</b> " + mat(esc(dist)) + "</p>");
      }
      if (p.justificacion) {
        html.push('<p class="retro-explicacion"><b>Explicación:</b> ' + mat(esc(p.justificacion)) + "</p>");
      }
      html.push("</div>");
    }
    html.push('<div class="fila">');
    html.push('<button class="boton secundario" id="btn-anterior"' + (num === 1 ? " disabled" : "") + ">Anterior</button>");
    if (num < total) html.push('<button class="boton" id="btn-siguiente">Siguiente</button>');
    else html.push('<button class="boton" id="btn-finalizar">Finalizar y calificar</button>');
    html.push("</div>");
    html.push(botonReporte(0));
    html.push('<div id="zona-reporte"></div>');
    html.push('<div class="fila"><button class="boton suave" id="btn-abandonar">Salir</button></div>');
    html.push("</div>");

    $("#vista").innerHTML = html.join("");
    engancharReportes([{ situacion: s, pregunta: p, numero: num }]);
    if (PUB) PUB.montar();

    document.querySelectorAll("[data-opcion]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (it.respuestas[it.indice]) return;          // ya respondida: queda fija
        it.respuestas[it.indice] = b.getAttribute("data-opcion");
        guardarAvance();
        pintarPregunta();                               // muestra la explicación
      });
    });
    var ant = $("#btn-anterior"); if (ant) ant.addEventListener("click", function () { it.indice--; guardarAvance(); pintarPregunta(); });
    var sig = $("#btn-siguiente");
    if (sig) sig.addEventListener("click", function () {
      if (!it.respuestas[it.indice]) { if (!window.confirm("No has marcado respuesta. ¿Continuar?")) return; }
      it.indice++; guardarAvance(); pintarPregunta();
    });
    var fin = $("#btn-finalizar");
    if (fin) fin.addEventListener("click", function () {
      var sin = it.items.length - Object.keys(it.respuestas).length;
      if (sin > 0 && !window.confirm("Quedan " + sin + " preguntas sin responder. ¿Calificar de todos modos?")) return;
      calificar();
    });
    $("#btn-abandonar").addEventListener("click", function () {
      if (window.confirm("¿Salir del simulacro? Se perderá este intento.")) { borrar(CLAVE_ESTADO); pararReloj(); estado.intento = null; vistaInicio(); }
    });
    iniciarReloj();
  }

  function guardarAvance() {
    var it = estado.intento;
    if (!it) return;
    guardar(CLAVE_ESTADO, {
      prueba: it.prueba, grado: it.grado, respuestas: it.respuestas, indice: it.indice, inicio: it.inicio,
      items: it.items.map(function (x) { return { s: x.situacion.id, p: x.pregunta.id }; })
    });
  }

  /* ---------- reloj ---------- */
  var temporizador = null;
  function iniciarReloj() {
    pararReloj();
    $("#reloj").hidden = false;
    var pintar = function () {
      var seg = Math.floor((Date.now() - estado.intento.inicio) / 1000);
      $("#tiempo").textContent = mmss(seg);
    };
    pintar();
    temporizador = setInterval(pintar, 1000);
  }
  function pararReloj() { if (temporizador) { clearInterval(temporizador); temporizador = null; } }

  /* ---------- calificación ---------- */
  function calificar() {
    pararReloj();
    var it = estado.intento;
    var aciertos = 0, total = it.items.length;
    var porCompetencia = {}, porArea = {};
    it.items.forEach(function (x, i) {
      var clave = (x.pregunta.clave || "").trim();
      var ok = it.respuestas[i] === clave;
      if (ok) aciertos++;
      var c = x.pregunta.competencia || "sin_competencia";
      porCompetencia[c] = porCompetencia[c] || { ok: 0, total: 0, prueba: x.situacion.prueba };
      porCompetencia[c].total++;
      if (ok) porCompetencia[c].ok++;
      var a = x.situacion.prueba;
      porArea[a] = porArea[a] || { ok: 0, total: 0 };
      porArea[a].total++;
      if (ok) porArea[a].ok++;
    });
    var seg = Math.floor((Date.now() - it.inicio) / 1000);
    estado.revision = { intento: it, aciertos: aciertos, total: total,
      porCompetencia: porCompetencia, porArea: porArea, segundos: seg };
    borrar(CLAVE_ESTADO);

    /* Queda registrado qué preguntas ya hizo esta cuenta para no repetirlas. */
    marcarHechas(it.items);

    var historial = leer(CLAVE_HISTORIAL, []);
    historial.unshift({
      prueba: nombrePrueba(it.prueba), grado: it.grado,
      aciertos: aciertos, total: total, segundos: seg,
      fecha: new Date().toLocaleDateString("es-CO", { day: "2-digit", month: "short" })
    });
    guardar(CLAVE_HISTORIAL, historial.slice(0, 20));

    /* Energía: cada respuesta incorrecta resta 1 (salvo en práctica libre). */
    if (ENE && !it.sinPuntos) {
      var errores = total - aciertos;
      var antesEnergia = ENE.estado().valor;
      var trasEnergia = ENE.gastar(errores);
      estado.revision.energia = {
        errores: errores,
        perdidas: antesEnergia - trasEnergia.valor,
        quedan: trasEnergia.valor,
        sinEnergia: trasEnergia.sinEnergia,
        esperaMs: trasEnergia.esperaMs
      };
      refrescarChipEnergia();
    }

    if (C && !it.sinPuntos) {
      var reg = C.registrarIntento({
        prueba: nombrePrueba(it.prueba), grado: it.grado,
        aciertos: aciertos, total: total, segundos: seg
      });
      estado.revision.puntosGanados = reg.intento.puntos;
      estado.revision.puntosTotales = reg.resumen.puntos;
      refrescarBotonCuenta();
    refrescarChipEnergia();
    }
    vistaResultado();
  }

  function vistaResultado() {
    var r = estado.revision;
    var pct = Math.round(r.aciertos * 100 / r.total);
    var nivel = pct >= 80 ? "Muy bien" : pct >= 60 ? "Bien" : pct >= 40 ? "Vas en camino" : "Necesitas repasar";
    var html = [];
    html.push('<div class="tarjeta">');
    html.push("<h2>" + esc(nivel) + "</h2>");
    html.push('<p class="ayuda">' + esc(nombrePrueba(r.intento.prueba)) +
      (r.intento.grado ? " · Grado " + r.intento.grado : "") + " · tiempo " + mmss(r.segundos) + "</p>");
    html.push('<div class="metricas">');
    html.push('<div class="metrica"><b>' + r.aciertos + "</b><span>aciertos</span></div>");
    html.push('<div class="metrica"><b>' + (r.total - r.aciertos) + "</b><span>errores</span></div>");
    html.push('<div class="metrica"><b>' + pct + "%</b><span>puntaje</span></div>");
    html.push("</div>");

    if (r.porArea && Object.keys(r.porArea).length > 1) {
      html.push("<h3>Por área</h3>");
      Object.keys(r.porArea).forEach(function (a) {
        var d = r.porArea[a];
        html.push('<div class="barra-comp"><span class="nombre">' + esc(NOMBRE_PRUEBA[a] || a) + "</span><b>" +
          d.ok + "/" + d.total + "</b></div>");
      });
    }
    html.push("<h3>Desempeño por competencia</h3>");
    Object.keys(r.porCompetencia).forEach(function (c) {
      var d = r.porCompetencia[c];
      var p = Math.round(d.ok * 100 / d.total);
      html.push('<div class="barra-comp"><span class="nombre">' +
        esc(nombreCompetencia(d.prueba || r.intento.prueba, c)) + '</span>' +
        '<span class="pista"><i style="width:' + p + '%"></i></span>' +
        "<b>" + d.ok + "/" + d.total + "</b></div>");
    });

    if (r.energia) {
      var ea = r.energia;
      html.push('<div class="aviso-energia' + (ea.sinEnergia ? " vacia" : "") + '">' +
        (ea.perdidas ? "−" + ea.perdidas + " ⚡ por " + ea.errores + (ea.errores === 1 ? " error" : " errores") : "Sin pérdida de energía") +
        " · te quedan <b>" + ea.quedan + "</b>" +
        (ea.sinEnergia ? " · vuelven en " + esc(ENE.textoEspera(ea.esperaMs)) : "") + "</div>");
    }
    if (r.intento && r.intento.sinPuntos) {
      html.push('<div class="aviso-energia">Práctica libre: este intento no suma puntos ni gasta energía.</div>');
    }
    if (r.puntosGanados != null) {
      html.push('<div class="aviso-puntos">+' + r.puntosGanados + " puntos · acumulado " +
        r.puntosTotales + " pts" + (C && C.esInvitado() ? ' · <button class="enlace" id="btn-pasar-cuenta">guardar en mi cuenta</button>' : "") + "</div>");
    }
    html.push('<div class="fila"><button class="boton" id="btn-revisar">Revisar respuestas</button></div>');
    html.push('<div class="fila"><button class="boton secundario" id="btn-otra">Hacer otro simulacro</button></div>');
    html.push("</div>");
    $("#vista").innerHTML = html.join("");
    $("#reloj").hidden = true;
    var pasar = $("#btn-pasar-cuenta");
    if (pasar) pasar.addEventListener("click", vistaCuenta);
    $("#btn-revisar").addEventListener("click", vistaRevision);
    $("#btn-otra").addEventListener("click", function () { estado.intento = null; estado.revision = null; vistaInicio(); });
  }

  function vistaRevision() {
    var r = estado.revision, it = r.intento;
    var paraReportar = [];
    var html = ['<div class="tarjeta"><h2>Revisión</h2><p class="ayuda">Toca una pregunta para ver la justificación.</p>' +
      '<div class="fila"><button class="boton secundario" id="btn-volver">Volver al resultado</button></div></div>'];
    it.items.forEach(function (x, i) {
      var p = x.pregunta, s = x.situacion;
      var elegida = it.respuestas[i];
      var clave = (p.clave || "").trim();
      var ok = elegida === clave;
      html.push('<div class="tarjeta">');
      html.push('<div class="meta"><span>Pregunta ' + (i + 1) + '</span><span>' +
        (ok ? '<span class="chip" style="background:#e7f6ee;color:#1f8a52">Correcta</span>'
            : '<span class="chip" style="background:#fdecea;color:#b3261e">Incorrecta</span>') + "</span></div>");
      var areaRev = s.prueba || it.prueba;
      html.push('<div class="chips"><span class="chip gris">' + esc(NOMBRE_PRUEBA[areaRev] || areaRev) + "</span>" +
        '<span class="chip gris">' + esc(nombreCompetencia(areaRev, p.competencia)) + "</span>" +
        '<span class="chip gris">' + esc(nombreCategoria(areaRev, p.categoria)) + "</span></div>");
      html.push(bloqueImagen(p));
      html.push('<div class="enunciado">' + mat(esc(p.enunciado || "")) + "</div>");
      Object.keys(p.opciones || {}).sort().forEach(function (l) {
        var texto = (p.opciones || {})[l];
        if (!texto) return;
        var cls = "opcion";
        if (l === clave) cls += " correcta";
        else if (l === elegida) cls += " incorrecta";
        html.push('<button class="' + cls + '" disabled><span class="letra">' + l + "</span><span>" + mat(esc(texto)) + "</span></button>");
      });
      if (!elegida) html.push('<p class="ayuda">No marcaste respuesta en esta pregunta.</p>');
      if (p.justificacion) html.push('<div class="retro"><b>Justificación:</b> ' + mat(esc(p.justificacion)) + "</div>");
      var dist = p.distractores || {};
      var letras = Object.keys(dist);
      if (letras.length) {
        html.push('<div class="retro malo"><b>Por qué fallan las otras opciones:</b><ul style="margin:6px 0 0 16px">' +
          letras.map(function (l) { return "<li><b>" + l + ":</b> " + esc(dist[l]) + "</li>"; }).join("") + "</ul></div>");
      }
      paraReportar.push({ situacion: s, pregunta: p, numero: i + 1 });
      html.push(botonReporte(paraReportar.length - 1));
      html.push("</div>");
    });
    $("#vista").innerHTML = html.join("");
    engancharReportes(paraReportar);
    $("#btn-volver").addEventListener("click", vistaResultado);
  }

  /* ---------- visor de pruebas oficiales ---------- */
  /* ---------- arranque ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    /* Enlace al contenido del sitio (no existe dentro del APK, que va sin conexión) */
    if (location.protocol !== "file:") {
      var pie = document.querySelector(".pie");
      if (pie) pie.insertAdjacentHTML("beforeend",
        ' · <a href="contenido/index.html">Guías y preguntas explicadas</a>');
    }
    /* Reenviar reportes que quedaron en cola por falta de conexión. */
    if (window.SABER11_SUPABASE) reintentarReportes();

    /* Dentro del APK: botón para buscar actualizaciones a mano. */
    if (window.AppSaber11 && window.AppSaber11.postMessage) {
      var pieApp = document.querySelector(".pie");
      if (pieApp) pieApp.insertAdjacentHTML("beforeend",
        ' · <button class="enlace" id="btn-actualizar" type="button">Buscar actualización</button>');
      var bAct = document.getElementById("btn-actualizar");
      if (bAct) bAct.addEventListener("click", function () {
        try { window.AppSaber11.postMessage("actualizar"); } catch (e) {}
      });
    }

    var bCuenta = $("#btn-cuenta");
    if (bCuenta) bCuenta.addEventListener("click", vistaCuenta);
    refrescarBotonCuenta();
    refrescarChipEnergia();
    if (!BANCO.length) {
      $("#vista").innerHTML = '<div class="tarjeta"><div class="aviso">No se encontró el banco de preguntas dentro de la app.</div></div>';
      return;
    }
    var guardado = leer(CLAVE_ESTADO, null);
    if (guardado && guardado.items && guardado.items.length) {
      var reconstruct = guardado.items.map(function (ref) {
        var sit = BANCO.filter(function (s) { return s.id === ref.s; })[0];
        if (!sit) return null;
        var pre = (sit.preguntas || []).filter(function (q) { return q.id === ref.p; })[0];
        return pre ? { situacion: sit, pregunta: pre } : null;
      }).filter(Boolean);
      if (reconstruct.length === guardado.items.length) {
        estado.intento = { prueba: guardado.prueba, grado: guardado.grado, items: reconstruct,
          indice: guardado.indice || 0, respuestas: guardado.respuestas || {}, inicio: guardado.inicio || Date.now(),
          sinPuntos: !!guardado.sinPuntos };
        pintarPregunta();
        return;
      }
      borrar(CLAVE_ESTADO);
    }
    vistaInicio();
  });
})();
