/* Persistencia del banco: servidor local (API) o localStorage (ventana.Saber11Almacen) */
window.Saber11Almacen = (function () {
  "use strict";

  var CLAVE = "saber11.banco";
  var MODO = "navegador";

  var COLUMNAS = [
    "id_situacion", "prueba", "titulo", "contexto", "tipo_contexto", "representacion", "recurso_tipo",
    "recurso_contenido", "grado", "dificultad", "autor", "institucion", "licencia", "estado",
    "id_pregunta", "enunciado", "opcion_a", "opcion_b", "opcion_c", "opcion_d", "clave",
    "competencia", "afirmacion", "evidencia", "categoria", "tipo_contenido", "contenido",
    "justificacion", "distractor_a", "distractor_b", "distractor_c", "distractor_d",
    "tiempo_estimado", "pregunta_dificultad"
  ];

  function bancoVacio() {
    return { version: 1, actualizado: new Date().toISOString(), situaciones: [] };
  }

  function clonar(objeto) {
    return JSON.parse(JSON.stringify(objeto));
  }

  function semilla() {
    var s = window.SABER11_BANCO_SEED;
    if (s && Array.isArray(s.situaciones)) {
      var b = clonar(s);
      b.version = b.version || 1;
      b.actualizado = b.actualizado || new Date().toISOString();
      return b;
    }
    return bancoVacio();
  }

  function normalizar(banco) {
    var b = banco && typeof banco === "object" ? banco : bancoVacio();
    if (!Array.isArray(b.situaciones)) b.situaciones = [];
    if (!b.version) b.version = 1;
    b.actualizado = new Date().toISOString();
    return b;
  }

  function leerLocal() {
    try {
      var crudo = window.localStorage.getItem(CLAVE);
      if (!crudo) return null;
      var b = JSON.parse(crudo);
      if (!b || !Array.isArray(b.situaciones)) return null;
      return b;
    } catch (e) {
      return null;
    }
  }

  function escribirLocal(banco) {
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(banco));
      return { ok: true, modo: "navegador" };
    } catch (e) {
      return { ok: false, modo: "navegador", error: "No fue posible guardar en el navegador: " + e.message };
    }
  }

  function peticion(metodo, ruta, cuerpo) {
    var opciones = { method: metodo, cache: "no-store", headers: {} };
    if (cuerpo !== undefined) {
      opciones.headers["Content-Type"] = "application/json";
      opciones.body = JSON.stringify(cuerpo);
    }
    return fetch(ruta, opciones).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        return { ok: r.ok, estado: r.status, datos: j };
      });
    });
  }

  function detectarModo() {
    if (window.location.protocol === "file:") {
      MODO = "navegador";
      return Promise.resolve(MODO);
    }
    return peticion("GET", "api/estado").then(function (r) {
      if (r.ok && r.datos && r.datos.ok !== false) {
        MODO = "servidor";
      } else {
        MODO = "navegador";
      }
      return MODO;
    }).catch(function () {
      MODO = "navegador";
      return MODO;
    });
  }

  /* ---------------- modo nube (Supabase) ---------------- */

  var CLAVE_MODO = "saber11.modo";

  function modoGuardado() {
    try { return window.localStorage.getItem(CLAVE_MODO) || "local"; } catch (e) { return "local"; }
  }

  function fijarModoNube(activo) {
    try { window.localStorage.setItem(CLAVE_MODO, activo ? "nube" : "local"); } catch (e) { /* ignorar */ }
  }

  function nube() {
    return window.Saber11Nube || null;
  }

  function usandoNube() {
    var n = nube();
    return modoGuardado() === "nube" && !!n && n.configurado() && n.haySesion();
  }

  /* Rellena huecos de la copia guardada con la semilla: añade las situaciones que
     falten y recupera imágenes o recursos que la copia no tenga. Nunca sobrescribe
     contenido que el docente ya haya editado. */
  function sincronizarConSemilla(local, semillaDisponible) {
    var sem = (semillaDisponible && semillaDisponible.situaciones) || [];
    if (!sem.length) return { banco: local, cambios: 0 };
    if (!Array.isArray(local.situaciones)) local.situaciones = [];
    var porId = {};
    local.situaciones.forEach(function (s) { porId[s.id] = s; });
    var cambios = 0;
    sem.forEach(function (sSem) {
      var sLoc = porId[sSem.id];
      if (!sLoc) {
        local.situaciones.push(clonar(sSem));
        cambios++;
        return;
      }
      if ((!sLoc.recurso || typeof sLoc.recurso === "string") && sSem.recurso && typeof sSem.recurso === "object") {
        sLoc.recurso = clonar(sSem.recurso);
        cambios++;
      }
      if (!sLoc.imagen && sSem.imagen) { sLoc.imagen = clonar(sSem.imagen); cambios++; }
      var preguntasLoc = sLoc.preguntas || [];
      (sSem.preguntas || []).forEach(function (qSem) {
        var qLoc = preguntasLoc.filter(function (q) { return q.id === qSem.id; })[0];
        if (!qLoc) { preguntasLoc.push(clonar(qSem)); cambios++; return; }
        if (!qLoc.imagen && qSem.imagen) { qLoc.imagen = clonar(qSem.imagen); cambios++; }
      });
      sLoc.preguntas = preguntasLoc;
    });
    return { banco: local, cambios: cambios };
  }

  function cargarBanco() {
    if (usandoNube()) {
      return nube().cargarBanco().then(function (b) {
        b.modo = "nube";
        return b;
      }).catch(function (e) {
        throw new Error("No se pudo leer la nube: " + (e.message || e));
      });
    }
    if (MODO === "servidor") {
      return peticion("GET", "api/banco").then(function (r) {
        if (r.ok && r.datos && Array.isArray(r.datos.situaciones)) return r.datos;
        throw new Error("respuesta inválida del servidor");
      }).catch(function () {
        MODO = "navegador";
        return cargarBanco();
      });
    }
    var local = leerLocal();
    var semillaDisponible = semilla();
    /* Si el banco guardado en el navegador quedó vacío (por ejemplo tras abrir
       una versión publicada sin semilla) y hay semilla con datos, se usa la
       semilla: evita que la app aparezca sin preguntas. */
    if (local && (local.situaciones || []).length === 0 && (semillaDisponible.situaciones || []).length > 0) {
      escribirLocal(normalizar(semillaDisponible));
      return Promise.resolve(normalizar(semillaDisponible));
    }
    if (local) {
      var sincronizado = sincronizarConSemilla(local, semillaDisponible);
      if (sincronizado.cambios > 0) {
        escribirLocal(normalizar(sincronizado.banco));
        return Promise.resolve(sincronizado.banco);
      }
      return Promise.resolve(local);
    }
    var inicial = normalizar(semillaDisponible);
    escribirLocal(inicial);
    return Promise.resolve(inicial);
  }

  function guardarBanco(banco) {
    var b = normalizar(banco);
    if (usandoNube()) {
      return nube().guardarBanco(b).then(function (r) {
        return { ok: r.ok, modo: "nube", subidas: r.subidas, fallos: r.fallos };
      });
    }
    if (MODO === "servidor") {
      return peticion("PUT", "api/banco", b).then(function (r) {
        if (r.ok && r.datos && r.datos.ok !== false) return { ok: true, modo: "servidor" };
        throw new Error((r.datos && r.datos.error) || "el servidor rechazó el guardado");
      }).catch(function (e) {
        MODO = "navegador";
        var alterno = escribirLocal(b);
        return { ok: alterno.ok, modo: "navegador", error: "Servidor no disponible (" + e.message + "). Se guardó en el navegador y la sesión continúa en ese modo." };
      });
    }
    return Promise.resolve(escribirLocal(b));
  }

  function guardarSituacion(situacion) {
    if (usandoNube()) {
      return nube().guardarSituacion(situacion).then(function (r) {
        return { ok: true, modo: "nube", situacion: situacion, avisoRevision: r.avisoRevision };
      });
    }
    return cargarBanco().then(function (banco) {
      var copia = clonar(situacion);
      copia.actualizado = new Date().toISOString();
      if (!copia.creado) copia.creado = copia.actualizado;
      var reemplazada = false;
      banco.situaciones = banco.situaciones.map(function (s) {
        if (s.id === copia.id) { reemplazada = true; return copia; }
        return s;
      });
      if (!reemplazada) banco.situaciones.push(copia);
      return guardarBanco(banco).then(function (r) {
        return { ok: r.ok, modo: r.modo, error: r.error, situacion: copia };
      });
    });
  }

  function eliminarSituacion(id) {
    if (usandoNube()) {
      return nube().eliminarSituacion(id).then(function () {
        return { ok: true, modo: "nube" };
      });
    }
    return cargarBanco().then(function (banco) {
      banco.situaciones = banco.situaciones.filter(function (s) { return s.id !== id; });
      return guardarBanco(banco);
    });
  }

  /* ---------------- CSV ---------------- */

  function celda(valor) {
    var v = valor == null ? "" : String(valor);
    if (/[",\n\r]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
    return v;
  }

  function exportarCSV(banco) {
    var filas = [COLUMNAS.join(",")];
    (banco.situaciones || []).forEach(function (s) {
      (s.preguntas || [{}]).forEach(function (p) {
        var opciones = p.opciones || {};
        var dis = p.distractores || {};
        var recurso = s.recurso || {};
        var contenidoRecurso = recurso.contenido || "";
        if (recurso.pie) contenidoRecurso = contenidoRecurso ? contenidoRecurso + "\n\n" + recurso.pie : recurso.pie;
        var valores = [
          s.id, s.prueba || "matematicas", s.titulo, s.contexto, s.tipo_contexto, (s.representacion || []).join("|"),
          recurso.tipo || "", contenidoRecurso, s.grado, s.dificultad, s.autor,
          s.institucion, s.licencia, s.estado,
          p.id, p.enunciado, opciones.A, opciones.B, opciones.C, opciones.D, p.clave,
          p.competencia, p.afirmacion, p.evidencia, p.categoria, p.tipo_contenido, p.contenido,
          p.justificacion, dis.A, dis.B, dis.C, dis.D,
          p.tiempo_estimado, p.dificultad
        ];
        filas.push(valores.map(celda).join(","));
      });
    });
    return filas.join("\r\n");
  }

  function separarCSV(texto) {
    var filas = [];
    var fila = [];
    var campo = "";
    var entreComillas = false;
    var i = 0;
    var limpio = String(texto).replace(/^\uFEFF/, "");
    while (i < limpio.length) {
      var c = limpio[i];
      if (entreComillas) {
        if (c === '"') {
          if (limpio[i + 1] === '"') { campo += '"'; i += 2; continue; }
          entreComillas = false; i++; continue;
        }
        campo += c; i++; continue;
      }
      if (c === '"') { entreComillas = true; i++; continue; }
      if (c === ",") { fila.push(campo); campo = ""; i++; continue; }
      if (c === "\r") { i++; continue; }
      if (c === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; i++; continue; }
      campo += c; i++;
    }
    if (campo.length || fila.length) { fila.push(campo); filas.push(fila); }
    return filas.filter(function (f) { return f.join("").trim().length > 0; });
  }

  function importarCSV(texto, bancoActual) {
    var errores = [];
    var importadas = 0;
    var filas = separarCSV(texto);
    if (!filas.length) return { ok: false, importadas: 0, errores: ["El archivo CSV está vacío."], banco: bancoActual };

    var cabecera = filas[0].map(function (c) { return String(c).trim(); });
    var faltantes = COLUMNAS.filter(function (c) { return cabecera.indexOf(c) === -1; });
    if (faltantes.length) {
      return { ok: false, importadas: 0, errores: ["Faltan columnas obligatorias: " + faltantes.join(", ")], banco: bancoActual };
    }

    var banco = normalizar(clonar(bancoActual || bancoVacio()));
    var indice = {};
    var tocadas = {};
    banco.situaciones.forEach(function (s) { indice[s.id] = s; });

    filas.slice(1).forEach(function (fila, n) {
      var reg = {};
      cabecera.forEach(function (col, i) { reg[col] = (fila[i] == null ? "" : String(fila[i])).trim(); });
      var numFila = n + 2;

      if (!reg.id_situacion) { errores.push("Fila " + numFila + ": falta id_situacion."); return; }
      if (!reg.id_pregunta) { errores.push("Fila " + numFila + ": falta id_pregunta."); return; }

      var institucionFija = (window.SABER11_CONFIG && window.SABER11_CONFIG.institucion) || "";
      var situacion = indice[reg.id_situacion];
      if (!situacion) {
        situacion = {
          id: reg.id_situacion,
          prueba: reg.prueba || (window.SABER11_CONFIG && window.SABER11_CONFIG.pruebaPorDefecto) || "matematicas",
          titulo: reg.titulo,
          contexto: reg.contexto,
          tipo_contexto: reg.tipo_contexto,
          representacion: reg.representacion ? reg.representacion.split("|").filter(Boolean) : ["texto"],
          recurso: null,
          grado: Number(reg.grado) || 11,
          dificultad: reg.dificultad || "media",
          autor: reg.autor,
          institucion: institucionFija || reg.institucion,
          licencia: reg.licencia || "CC BY-NC-SA 4.0",
          estado: reg.estado || "borrador",
          creado: new Date().toISOString(),
          actualizado: new Date().toISOString(),
          preguntas: []
        };
        if (reg.recurso_tipo && reg.recurso_tipo !== "ninguna") {
          situacion.recurso = { tipo: reg.recurso_tipo, contenido: reg.recurso_contenido || "" };
        }
        banco.situaciones.push(situacion);
        indice[situacion.id] = situacion;
      } else {
        /* Actualiza los metadatos de la situación con los valores del CSV */
        if (reg.titulo) situacion.titulo = reg.titulo;
        if (reg.contexto) situacion.contexto = reg.contexto;
        if (reg.tipo_contexto) situacion.tipo_contexto = reg.tipo_contexto;
        if (reg.representacion) situacion.representacion = reg.representacion.split("|").filter(Boolean);
        if (reg.dificultad) situacion.dificultad = reg.dificultad;
        if (reg.autor) situacion.autor = reg.autor;
        if (institucionFija) situacion.institucion = institucionFija;
        else if (reg.institucion) situacion.institucion = reg.institucion;
        if (reg.licencia) situacion.licencia = reg.licencia;
        if (reg.estado) situacion.estado = reg.estado;
        if (reg.grado) situacion.grado = Number(reg.grado) || situacion.grado;
        if (reg.recurso_tipo && reg.recurso_tipo !== "ninguna") {
          situacion.recurso = { tipo: reg.recurso_tipo, contenido: reg.recurso_contenido || "" };
        } else if (reg.recurso_tipo === "ninguna" && reg.recurso_contenido === "") {
          situacion.recurso = null;
        }
        situacion.actualizado = new Date().toISOString();
      }

      var distractores = {};
      if (reg.distractor_a) distractores.A = reg.distractor_a;
      if (reg.distractor_b) distractores.B = reg.distractor_b;
      if (reg.distractor_c) distractores.C = reg.distractor_c;
      if (reg.distractor_d) distractores.D = reg.distractor_d;

      var pregunta = {
        id: reg.id_pregunta,
        prueba: situacion.prueba,
        enunciado: reg.enunciado,
        opciones: { A: reg.opcion_a, B: reg.opcion_b, C: reg.opcion_c, D: reg.opcion_d },
        clave: reg.clave.toUpperCase(),
        competencia: reg.competencia,
        afirmacion: reg.afirmacion,
        evidencia: reg.evidencia,
        categoria: reg.categoria,
        tipo_contenido: reg.tipo_contenido,
        contenido: reg.contenido,
        justificacion: reg.justificacion,
        distractores: distractores,
        tiempo_estimado: Number(reg.tiempo_estimado) || 2,
        dificultad: reg.pregunta_dificultad || "media"
      };

      situacion.preguntas = (situacion.preguntas || []).filter(function (p) { return p.id !== pregunta.id; });
      situacion.preguntas.push(pregunta);

      var validacion = window.Saber11Validacion;
      if (validacion) {
        var revision = validacion.validarPregunta(pregunta, situacion, window.SABER11_TAXONOMIA);
        revision.errores.forEach(function (e) { errores.push("Fila " + numFila + ": " + e); });
        revision.advertencias.forEach(function (a) { errores.push("Fila " + numFila + " (advertencia): " + a); });
      }
      importadas++;
      tocadas[situacion.id] = situacion;
    });

    if (window.Saber11Validacion && window.SABER11_TAXONOMIA) {
      Object.keys(tocadas).forEach(function (id) {
        var revision = window.Saber11Validacion.validarSituacion(tocadas[id], window.SABER11_TAXONOMIA);
        revision.errores.forEach(function (e) { errores.push("Situación " + id + ": " + e); });
      });
    }

    return { ok: importadas > 0, importadas: importadas, errores: errores, banco: banco };
  }

  /* ---------------- JSON ---------------- */

  function exportarJSON(banco) {
    return JSON.stringify(normalizar(clonar(banco || bancoVacio())), null, 2);
  }

  function importarJSON(texto, bancoActual) {
    var errores = [];
    var datos;
    try {
      datos = JSON.parse(texto);
    } catch (e) {
      return { ok: false, importadas: 0, errores: ["JSON inválido: " + e.message], banco: bancoActual };
    }
    var situaciones = Array.isArray(datos) ? datos : (datos && datos.situaciones);
    if (!Array.isArray(situaciones)) {
      return { ok: false, importadas: 0, errores: ["El JSON debe contener un arreglo «situaciones»."], banco: bancoActual };
    }
    var banco = normalizar(clonar(bancoActual || bancoVacio()));
    var importadas = 0;
    situaciones.forEach(function (s) {
      if (!s || !s.id) { errores.push("Situación sin id ignorada."); return; }
      if (!Array.isArray(s.preguntas)) s.preguntas = [];
      var pos = -1;
      banco.situaciones.forEach(function (x, i) { if (x.id === s.id) pos = i; });
      if (pos >= 0) banco.situaciones[pos] = s; else banco.situaciones.push(s);
      importadas++;
    });
    return { ok: true, importadas: importadas, errores: errores, banco: banco };
  }

  return {
    COLUMNAS: COLUMNAS,
    modoAlmacen: function () { return usandoNube() ? "nube" : MODO; },
    modoPreferido: modoGuardado,
    fijarModoNube: fijarModoNube,
    usandoNube: usandoNube,
    hayNube: function () { var n = nube(); return !!(n && n.configurado()); },
    detectarModo: detectarModo,
    cargarBanco: cargarBanco,
    guardarBanco: guardarBanco,
    guardarSituacion: guardarSituacion,
    eliminarSituacion: eliminarSituacion,
    bancoVacio: bancoVacio,
    semilla: semilla,
    exportarJSON: exportarJSON,
    importarJSON: importarJSON,
    exportarCSV: exportarCSV,
    importarCSV: importarCSV
  };
})();
