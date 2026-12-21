/* almacen-nube.js — banco de ítems en Supabase, con la identidad de Firebase Auth.
   Requiere window.SABER11_SUPABASE (ver supabase/config-cliente.js).
   Si no hay sesión de Firebase o no hay red, la app debe seguir usando Saber11Almacen (local). */
window.Saber11Nube = (function () {
  "use strict";

  var CFG = window.SABER11_SUPABASE || null;
  var cliente = null;

  function configurado() {
    return !!(CFG && CFG.url && CFG.publishableKey);
  }

  async function token() {
    try {
      var auth = window.firebase && window.firebase.auth ? window.firebase.auth() : null;
      var user = auth && auth.currentUser;
      if (!user) return null;
      return await user.getIdToken();
    } catch (e) {
      return null;
    }
  }

  var sesionCache = null;

  /* Envuelve una promesa de la nube con un límite de tiempo: si la red no
     responde, el banco local debe cargar igual. */
  function conLimite(promesa, ms) {
    return new Promise(function (ok, mal) {
      var t = setTimeout(function () { mal(new Error("la nube no respondió a tiempo")); }, ms || 5000);
      promesa.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); mal(e); });
    });
  }

  async function obtenerCliente() {
    if (cliente) return cliente;
    if (!configurado()) return null;
    var mod = await conLimite(import("https://esm.sh/@supabase/supabase-js@2"), 6000);
    var hayFirebase = !!(window.firebase && window.firebase.auth);
    cliente = mod.createClient(CFG.url, CFG.publishableKey, hayFirebase ? { accessToken: token } : {});
    if (cliente.auth && cliente.auth.onAuthStateChange) {
      cliente.auth.onAuthStateChange(function (_evento, sesionAuth) {
        if (sesionAuth && sesionAuth.user) {
          sesionCache = {
            autenticado: true,
            uid: sesionAuth.user.id,
            correo: sesionAuth.user.email,
            rol: (sesionCache && sesionCache.rol) || null,
            origen: "supabase"
          };
        } else if (sesionCache && sesionCache.origen === "supabase") {
          sesionCache = null;
        }
      });
    }
    return cliente;
  }

  function haySesion() {
    return !!(sesionCache && sesionCache.autenticado);
  }

  function sesionActual() {
    return sesionCache;
  }

  /* Lee el perfil del usuario (rol e institución) desde public.usuarios. */
  async function perfil() {
    var sb = await obtenerCliente();
    if (!sb || !sesionCache || !sesionCache.uid) return sesionCache;
    try {
      var r = await sb.from("usuarios").select("uid, correo, nombre, rol, institucion_id, activo").eq("uid", sesionCache.uid).maybeSingle();
      if (r && r.data) {
        sesionCache.rol = r.data.rol || null;
        sesionCache.institucion = r.data.institucion_id || null;
        sesionCache.nombre = r.data.nombre || null;
        sesionCache.activo = r.data.activo !== false;
      }
    } catch (e) { /* si falla, se conserva el rol de los metadatos */ }
    return sesionCache;
  }

  async function restaurarSesion() {
    var sb = await obtenerCliente();
    if (!sb) return null;
    if (sb.auth && sb.auth.getSession) {
      var r = await conLimite(sb.auth.getSession(), 4000);
      if (r && r.data && r.data.session && r.data.session.user) {
        sesionCache = {
          autenticado: true,
          uid: r.data.session.user.id,
          correo: r.data.session.user.email,
          rol: (sesionCache && sesionCache.rol) || null,
          origen: "supabase"
        };
        return await perfil();
      }
    }
    var info = await sesion();
    if (info.autenticado) {
      sesionCache = { autenticado: true, uid: info.uid, rol: info.rol, institucion: info.institucion, origen: "firebase" };
      return sesionCache;
    }
    return null;
  }

  async function iniciarSesion(correo, contrasena) {
    var sb = await obtenerCliente();
    if (!sb || !sb.auth) throw new Error("Supabase no está configurado");
    var r = await sb.auth.signInWithPassword({ email: correo, password: contrasena });
    if (r.error) throw new Error(r.error.message);
    sesionCache = {
      autenticado: true,
      uid: r.data.user.id,
      correo: r.data.user.email,
      rol: (r.data.user.user_metadata && r.data.user.user_metadata.rol) || null,
      origen: "supabase"
    };
    return await perfil();
  }

  async function registrar(correo, contrasena, nombre) {
    var sb = await obtenerCliente();
    if (!sb || !sb.auth) throw new Error("Supabase no está configurado");
    var r = await sb.auth.signUp({
      email: correo,
      password: contrasena,
      options: { data: { nombre: nombre || correo } }
    });
    if (r.error) throw new Error(r.error.message);
    if (r.data.session && r.data.session.user) {
      sesionCache = {
        autenticado: true,
        uid: r.data.session.user.id,
        correo: r.data.session.user.email,
        rol: null,
        origen: "supabase"
      };
      await perfil();
      return { requiereConfirmacion: false };
    }
    return { requiereConfirmacion: true };
  }

  async function cerrarSesion() {
    var sb = await obtenerCliente();
    if (sb && sb.auth) {
      try { await sb.auth.signOut(); } catch (e) { /* ignorar */ }
    }
    sesionCache = null;
    return { ok: true };
  }

  async function sesion() {
    var sb = await obtenerCliente();
    if (!sb) return { autenticado: false, motivo: "sin configuración" };
    var t = await token();
    if (!t) return { autenticado: false, motivo: "sin sesión de Firebase" };
    var partes = t.split(".");
    var payload = {};
    try {
      payload = JSON.parse(decodeURIComponent(escape(atob(partes[1].replace(/-/g, "+").replace(/_/g, "/")))));
    } catch (e) { payload = {}; }
    return { autenticado: true, uid: payload.sub || null, rol: payload.rol || null, institucion: payload.institucion_id || null };
  }

  function aSituacion(fila, preguntas, claves) {
    var mapa = {};
    (preguntas || []).forEach(function (p) { mapa[p.id] = p; });
    var clavesPorPregunta = {};
    (claves || []).forEach(function (c) { clavesPorPregunta[c.pregunta_id] = c; });
    return {
      id: fila.id_externo || fila.id,
      idNube: fila.id,
      prueba: fila.prueba || "matematicas",
      titulo: fila.titulo,
      contexto: fila.contexto,
      tipo_contexto: fila.tipo_contexto,
      representacion: fila.representacion || ["texto"],
      recurso: fila.recurso_tipo && fila.recurso_tipo !== "ninguna"
        ? { tipo: fila.recurso_tipo, contenido: fila.recurso_contenido || "", pie: fila.recurso_pie || "" }
        : null,
      imagen: fila.imagen_ruta
        ? { ruta: fila.imagen_ruta, pie: fila.imagen_pie || "", datos: "", nombre: String(fila.imagen_ruta).split("/").pop() }
        : null,
      grado: fila.grado,
      dificultad: fila.dificultad,
      autor: fila.autor_nombre,
      institucion: fila.institucion_nombre,
      licencia: fila.licencia,
      estado: fila.estado,
      creado: fila.creado,
      actualizado: fila.actualizado,
      preguntas: (preguntas || []).sort(function (a, b) { return a.orden - b.orden; }).map(function (p) {
        var cl = clavesPorPregunta[p.id] || {};
        return {
          id: "p" + String(p.orden).padStart(2, "0"),
          idNube: p.id,
          prueba: p.prueba || fila.prueba || "matematicas",
          enunciado: p.enunciado,
          opciones: (function () {
            var o = { A: p.opcion_a, B: p.opcion_b, C: p.opcion_c, D: p.opcion_d }, limpio = {};
            Object.keys(o).forEach(function (k) { if (o[k] != null && String(o[k]).trim() !== "") limpio[k] = o[k]; });
            return limpio;
          })(),
          clave: (cl.clave || "").trim(),
          competencia: p.competencia,
          afirmacion: p.afirmacion,
          evidencia: p.evidencia,
          categoria: p.categoria,
          tipo_contenido: p.tipo_contenido,
          contenido: p.contenido,
          justificacion: cl.justificacion || "",
          distractores: cl.distractores || {},
          tiempo_estimado: p.tiempo_estimado,
          dificultad: p.dificultad,
          imagen: p.imagen_ruta
            ? { ruta: p.imagen_ruta, pie: p.imagen_pie || "", datos: "", nombre: String(p.imagen_ruta).split("/").pop() }
            : null
        };
      })
    };
  }

  async function cargarBanco() {
    var sb = await obtenerCliente();
    if (!sb) throw new Error("Supabase no configurado");
    var sit = await sb.from("situaciones").select("*").order("creado", { ascending: false });
    if (sit.error) throw new Error(sit.error.message);
    var pre = await sb.from("preguntas").select("*");
    if (pre.error) throw new Error(pre.error.message);
    var cla = await sb.from("claves_pregunta").select("*");
    var claves = cla.error ? [] : cla.data;
    var porSituacion = {};
    (pre.data || []).forEach(function (p) {
      (porSituacion[p.situacion_id] = porSituacion[p.situacion_id] || []).push(p);
    });
    var salida = (sit.data || []).map(function (s) { return aSituacion(s, porSituacion[s.id] || [], claves); });
    for (var i = 0; i < salida.length; i++) {
      if (salida[i].imagen && salida[i].imagen.ruta) {
        var url = await urlImagen(salida[i].imagen.ruta);
        if (url) salida[i].imagen.datos = url;
      }
      /* Imágenes propias de cada pregunta (una por pregunta, no por situación) */
      var preguntasConImagen = salida[i].preguntas || [];
      for (var j = 0; j < preguntasConImagen.length; j++) {
        if (preguntasConImagen[j].imagen && preguntasConImagen[j].imagen.ruta) {
          var urlPregunta = await urlImagen(preguntasConImagen[j].imagen.ruta);
          if (urlPregunta) preguntasConImagen[j].imagen.datos = urlPregunta;
        }
      }
    }
    return {
      version: 1,
      actualizado: new Date().toISOString(),
      origen: "nube",
      situaciones: salida
    };
  }

  var institucionCache = null;

  async function institucionId() {
    if (institucionCache) return institucionCache;
    if (sesionCache && sesionCache.institucion) {
      institucionCache = sesionCache.institucion;
      return institucionCache;
    }
    var sb = await obtenerCliente();
    if (!sb || !sesionCache || !sesionCache.uid) return null;
    var r = await sb.from("usuarios").select("institucion_id").eq("uid", sesionCache.uid).maybeSingle();
    if (r && r.data && r.data.institucion_id) {
      institucionCache = r.data.institucion_id;
      return institucionCache;
    }
    var cfg = window.SABER11_CONFIG || {};
    if (cfg.institucion) {
      var inst = await sb.from("instituciones").select("id").eq("nombre", cfg.institucion).maybeSingle();
      if (inst && inst.data) {
        institucionCache = inst.data.id;
        return institucionCache;
      }
    }
    return null;
  }

  async function guardarSituacion(situacion) {
    var sb = await obtenerCliente();
    if (!sb) throw new Error("Supabase no configurado");
    var ses = sesionCache;
    if (!ses || !ses.autenticado) {
      ses = await restaurarSesion();
    }
    if (!ses || !ses.autenticado) throw new Error("Necesitas iniciar sesión en la nube");

    var cabecera = {
      id_externo: situacion.id,
      prueba: situacion.prueba || "matematicas",
      titulo: situacion.titulo,
      contexto: situacion.contexto,
      tipo_contexto: situacion.tipo_contexto,
      representacion: situacion.representacion || ["texto"],
      recurso_tipo: situacion.recurso ? situacion.recurso.tipo : "ninguna",
      recurso_contenido: situacion.recurso ? situacion.recurso.contenido : null,
      recurso_pie: situacion.recurso ? situacion.recurso.pie : null,
      imagen_ruta: situacion.imagen ? situacion.imagen.ruta || null : null,
      imagen_pie: situacion.imagen ? situacion.imagen.pie || null : null,
      grado: situacion.grado || 11,
      dificultad: situacion.dificultad || "media",
      autor_uid: ses.uid,
      autor_nombre: situacion.autor || null,
      institucion_nombre: (window.SABER11_CONFIG && window.SABER11_CONFIG.institucion) || situacion.institucion || null,
      licencia: situacion.licencia || "CC BY-NC-SA 4.0",
      estado: situacion.estado || "borrador",
      institucion_id: (await institucionId()) || ses.institucion || null
    };

    /* Si la imagen viene embebida (data URL), se sube al bucket y se guarda solo la ruta */
    if (situacion.imagen && situacion.imagen.datos && String(situacion.imagen.datos).indexOf("data:") === 0) {
      try {
        var respuesta = await fetch(situacion.imagen.datos);
        var blobImagen = await respuesta.blob();
        var subtipo = (blobImagen.type.split("/")[1] || "webp").replace("+xml", "");
        var archivoImagen = new File([blobImagen], situacion.id + "." + subtipo, { type: blobImagen.type });
        cabecera.imagen_ruta = await subirImagen(archivoImagen, situacion.id);
      } catch (e) {
        /* si falla la subida, la situación se guarda sin imagen */
      }
    }

    var existe = await sb.from("situaciones").select("id").eq("id_externo", situacion.id).maybeSingle();
    var idNube = existe.data ? existe.data.id : null;
    var avisoRevision = false;
    if (idNube) {
      var up = await sb.from("situaciones").update(cabecera).eq("id", idNube).select("id");
      var bloqueada = !!up.error || !up.data || up.data.length === 0;
      if (bloqueada) {
        if ((situacion.estado || "borrador") === "publicado") {
          cabecera.estado = "revision";
          var reintento = await sb.from("situaciones").update(cabecera).eq("id", idNube).select("id");
          if (reintento.error || !reintento.data || reintento.data.length === 0) {
            throw new Error("No tienes permiso para modificar esta situación en la nube" +
              (reintento.error ? ": " + reintento.error.message : " (puede pertenecer a otro docente)"));
          }
          avisoRevision = true;
        } else {
          throw new Error("No tienes permiso para modificar esta situación en la nube" +
            (up.error ? ": " + up.error.message : " (puede pertenecer a otro docente)"));
        }
      }
    } else {
      var ins = await sb.from("situaciones").insert(cabecera).select("id").single();
      if (ins.error) throw new Error(ins.error.message);
      idNube = ins.data.id;
    }

    var preguntas = situacion.preguntas || [];
    for (var i = 0; i < preguntas.length; i++) {
      var p = preguntas[i];
      var fila = {
        situacion_id: idNube,
        prueba: cabecera.prueba,
        orden: i + 1,
        enunciado: p.enunciado,
        opcion_a: p.opciones.A || "", opcion_b: p.opciones.B || "", opcion_c: p.opciones.C || "",
        opcion_d: p.opciones.D || "",
        competencia: p.competencia,
        afirmacion: p.afirmacion != null ? String(p.afirmacion) : "",
        evidencia: p.evidencia != null ? String(p.evidencia) : "",
        categoria: p.categoria,
        tipo_contenido: p.tipo_contenido || "generico",
        contenido: p.contenido,
        tiempo_estimado: p.tiempo_estimado || 2,
        dificultad: p.dificultad || "media"
      };
      /* Imagen de la pregunta: si viene embebida (data URL) se sube al bucket */
      fila.imagen_ruta = p.imagen ? (p.imagen.ruta || null) : null;
      fila.imagen_pie = p.imagen ? (p.imagen.pie || null) : null;
      if (p.imagen && p.imagen.datos && String(p.imagen.datos).indexOf("data:") === 0) {
        try {
          var respP = await fetch(p.imagen.datos);
          var blobP = await respP.blob();
          var subP = (blobP.type.split("/")[1] || "webp").replace("+xml", "");
          var archP = new File([blobP], situacion.id + "-" + (i + 1) + "." + subP, { type: blobP.type });
          fila.imagen_ruta = await subirImagen(archP, situacion.id);
        } catch (e) { /* si falla, la pregunta se guarda sin imagen */ }
      }
      var res = await sb.from("preguntas")
        .upsert(fila, { onConflict: "situacion_id,orden" })
        .select("id").single();
      if (res.error) throw new Error(res.error.message);
      var cl = await sb.from("claves_pregunta").upsert({
        pregunta_id: res.data.id,
        clave: p.clave,
        justificacion: p.justificacion,
        distractores: p.distractores || {}
      }, { onConflict: "pregunta_id" });
      if (cl.error) throw new Error(cl.error.message);
    }
    return { ok: true, idNube: idNube, avisoRevision: avisoRevision };
  }

  async function eliminarSituacion(idExterno) {
    var sb = await obtenerCliente();
    if (!sb) throw new Error("Supabase no configurado");
    var r = await sb.from("situaciones").delete().eq("id_externo", idExterno);
    if (r.error) throw new Error(r.error.message);
    /* El borrado no siempre devuelve las filas afectadas: se confirma releyendo. */
    var quedo = await sb.from("situaciones").select("id").eq("id_externo", idExterno).maybeSingle();
    if (quedo && quedo.data) {
      throw new Error("No se eliminó nada: en la nube solo coordinación o administración puede borrar situaciones ajenas.");
    }
    return { ok: true };
  }

  async function guardarBanco(banco) {
    var subidas = 0;
    var fallos = [];
    var situaciones = (banco && banco.situaciones) || [];
    for (var i = 0; i < situaciones.length; i++) {
      try {
        await guardarSituacion(situaciones[i]);
        subidas++;
      } catch (e) {
        fallos.push((situaciones[i].id || "?") + ": " + (e.message || e));
      }
    }
    return { ok: fallos.length === 0, subidas: subidas, fallos: fallos };
  }

  async function subirImagen(archivo, idExterno) {
    var sb = await obtenerCliente();
    if (!sb) throw new Error("Supabase no configurado");
    var ext = (archivo.name.split(".").pop() || "png").toLowerCase();
    var ruta = idExterno + "/" + crypto.randomUUID() + "." + ext;
    var subida = await sb.storage.from(CFG.bucketItems).upload(ruta, archivo, {
      contentType: archivo.type, upsert: true
    });
    if (subida.error) throw new Error(subida.error.message);
    return ruta;
  }

  async function urlImagen(ruta, segundos) {
    var sb = await obtenerCliente();
    if (!sb || !ruta) return null;
    var r = await sb.storage.from(CFG.bucketItems).createSignedUrl(ruta, segundos || 604800);
    return r.error ? null : r.data.signedUrl;
  }

  async function resultados(intentoId) {
    var sb = await obtenerCliente();
    if (!sb) throw new Error("Supabase no configurado");
    var global = await sb.from("v_resultado_intento").select("*").eq("intento_id", intentoId).maybeSingle();
    var porEvidencia = await sb.from("v_desempeno_por_evidencia").select("*").eq("intento_id", intentoId);
    return { global: global.data, evidencias: porEvidencia.data || [] };
  }

  return {
    configurado: configurado,
    perfil: perfil,
    sesion: sesion,
    haySesion: haySesion,
    sesionActual: sesionActual,
    restaurarSesion: restaurarSesion,
    iniciarSesion: iniciarSesion,
    registrar: registrar,
    cerrarSesion: cerrarSesion,
    cargarBanco: cargarBanco,
    guardarBanco: guardarBanco,
    guardarSituacion: guardarSituacion,
    eliminarSituacion: eliminarSituacion,
    subirImagen: subirImagen,
    urlImagen: urlImagen,
    resultados: resultados
  };
})();
