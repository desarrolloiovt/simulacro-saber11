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

  async function obtenerCliente() {
    if (cliente) return cliente;
    if (!configurado()) return null;
    var mod = await import("https://esm.sh/@supabase/supabase-js@2");
    cliente = mod.createClient(CFG.url, CFG.publishableKey, { accessToken: token });
    return cliente;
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
      titulo: fila.titulo,
      contexto: fila.contexto,
      tipo_contexto: fila.tipo_contexto,
      representacion: fila.representacion || ["texto"],
      recurso: fila.recurso_tipo && fila.recurso_tipo !== "ninguna"
        ? { tipo: fila.recurso_tipo, contenido: fila.recurso_contenido || "", pie: fila.recurso_pie || "" }
        : null,
      imagen: fila.imagen_ruta ? { ruta: fila.imagen_ruta, pie: fila.imagen_pie || "", datos: "" } : null,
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
          enunciado: p.enunciado,
          opciones: (function () {
            /* Algunos ítems (Inglés) traen tres opciones: las vacías no se muestran. */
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
          dificultad: p.dificultad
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
    return {
      version: 1,
      actualizado: new Date().toISOString(),
      origen: "nube",
      situaciones: (sit.data || []).map(function (s) { return aSituacion(s, porSituacion[s.id] || [], claves); })
    };
  }

  async function guardarSituacion(situacion) {
    var sb = await obtenerCliente();
    if (!sb) throw new Error("Supabase no configurado");
    var s = sesion();
    var ses = await s;
    if (!ses.autenticado) throw new Error("Necesitas iniciar sesión");

    var cabecera = {
      id_externo: situacion.id,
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
      institucion_nombre: situacion.institucion || null,
      licencia: situacion.licencia || "CC BY-NC-SA 4.0",
      estado: situacion.estado || "borrador",
      institucion_id: ses.institucion || null
    };

    var existe = await sb.from("situaciones").select("id").eq("id_externo", situacion.id).maybeSingle();
    var idNube = existe.data ? existe.data.id : null;
    if (idNube) {
      var up = await sb.from("situaciones").update(cabecera).eq("id", idNube);
      if (up.error) throw new Error(up.error.message);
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
        orden: i + 1,
        enunciado: p.enunciado,
        opcion_a: p.opciones.A || "", opcion_b: p.opciones.B || "", opcion_c: p.opciones.C || "",
        opcion_d: p.opciones.D || "",
        competencia: p.competencia,
        afirmacion: String(p.afirmacion),
        evidencia: String(p.evidencia),
        categoria: p.categoria,
        tipo_contenido: p.tipo_contenido,
        contenido: p.contenido,
        tiempo_estimado: p.tiempo_estimado || 2,
        dificultad: p.dificultad || "media"
      };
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
    return { ok: true, idNube: idNube };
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
    cargarBanco: cargarBanco,
    guardarSituacion: guardarSituacion,
    eliminarSituacion: eliminarSituacion,
    subirImagen: subirImagen,
    urlImagen: urlImagen,
    resultados: resultados
  };
})();
