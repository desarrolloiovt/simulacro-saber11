/* Validación de ítems según reglas de calidad ICFES (ventana.Saber11Validacion) */
window.Saber11Validacion = (function () {
  "use strict";

  var LETRAS = ["A", "B", "C", "D"];

  /* Letras realmente presentes en las opciones (los ítems de Inglés pueden tener 3). */
  function letrasDe(p) {
    var ops = (p && p.opciones) || {};
    var l = Object.keys(ops).filter(function (k) { return /^[A-D]$/.test(k); }).sort();
    return l.length >= 2 ? l : LETRAS;
  }
  var PROHIBIDOS = [/todas las anteriores/i, /ninguna de las anteriores/i, /todas las opciones/i, /^ninguna$/i, /^todas$/i];

  function competencia(tax, id) {
    for (var i = 0; i < tax.competencias.length; i++) {
      if (tax.competencias[i].id === id) return tax.competencias[i];
    }
    return null;
  }

  function evidenciaValida(tax, compId, afId, evId) {
    var c = competencia(tax, compId);
    if (!c) return false;
    var afs = c.afirmaciones || [];
    for (var i = 0; i < afs.length; i++) {
      if (String(afs[i].id) !== String(afId)) continue;
      return (afs[i].evidencias || []).some(function (e) { return String(e.id) === String(evId); });
    }
    return false;
  }

  function contenidoValido(tax, categoriaId, tipo, contenido) {
    var cat = (tax.categorias || []).filter(function (c) { return c.id === categoriaId; })[0];
    if (!cat) return false;
    var lista;
    if (cat.genericos || cat.no_genericos) {
      lista = tipo === "no_generico" ? cat.no_genericos : cat.genericos;
    } else {
      lista = cat.items || [];
    }
    return (lista || []).indexOf(contenido) !== -1;
  }

  function texto(valor) { return (valor == null ? "" : String(valor)).trim(); }

  function validarPregunta(p, s, tax) {
    var errores = [];
    var advertencias = [];
    var etiqueta = "Pregunta " + (texto(p.id) || "(sin id)") + ": ";

    if (texto(p.enunciado).length < 15) {
      errores.push(etiqueta + "el enunciado debe formular la tarea de evaluación (mínimo 15 caracteres).");
    }
    if (texto(p.enunciado).length > 240) {
      advertencias.push(etiqueta + "el enunciado supera 240 caracteres; conviene dividirlo.");
    }

    var opciones = p.opciones || {};
    var vistas = [];
    letrasDe(p).forEach(function (l) {
      var v = texto(opciones[l]);
      if (!v) errores.push(etiqueta + "falta la opción " + l + ".");
      else if (vistas.indexOf(v.toLowerCase()) !== -1) errores.push(etiqueta + "la opción " + l + " repite otra opción.");
      if (v) {
        vistas.push(v.toLowerCase());
        PROHIBIDOS.forEach(function (re) {
          if (re.test(v)) errores.push(etiqueta + "la opción " + l + " usa «" + v + "», prohibido por la regla R04.");
        });
      }
    });

    if (letrasDe(p).indexOf(p.clave) === -1) errores.push(etiqueta + "la clave debe ser una de las opciones (" + letrasDe(p).join(", ") + ").");
    else if (!texto(opciones[p.clave])) errores.push(etiqueta + "la clave apunta a una opción vacía.");

    var comp = competencia(tax, p.competencia);
    if (!comp) {
      errores.push(etiqueta + "competencia desconocida.");
    } else {
      var tieneEvidencias = (comp.afirmaciones || []).some(function (a) { return (a.evidencias || []).length; });
      if (tieneEvidencias && !evidenciaValida(tax, p.competencia, p.afirmacion, p.evidencia)) {
        errores.push(etiqueta + "la evidencia " + (p.evidencia || "(vacía)") + " no pertenece a la competencia/afirmación indicada (regla R05).");
      }
    }

    if (!texto(p.contenido)) {
      var etiquetaEje = (tax && tax.categorias_etiqueta) ? String(tax.categorias_etiqueta).toLowerCase() : "contenido específico";
      errores.push(etiqueta + "falta el " + etiquetaEje + ".");
    } else if (!contenidoValido(tax, p.categoria, p.tipo_contenido, p.contenido)) {
      var catActual = (tax.categorias || []).filter(function (c) { return c.id === p.categoria; })[0];
      var listaEsperada = catActual
        ? (catActual.genericos || catActual.no_genericos ? (p.tipo_contenido === "no_generico" ? catActual.no_genericos : catActual.genericos) : catActual.items)
        : [];
      errores.push(etiqueta + "el valor no figura en la lista de «" + ((catActual && catActual.nombre) || p.categoria) + "». Opciones válidas: " + (listaEsperada || []).join(" · "));
    }

    if (texto(p.justificacion).length < 20) errores.push(etiqueta + "la justificación debe explicar el procedimiento (mínimo 20 caracteres).");

    var distractores = p.distractores || {};
    letrasDe(p).forEach(function (l) {
      if (l === p.clave) return;
      if (!texto(distractores[l])) advertencias.push(etiqueta + "falta documentar el error típico de la opción " + l + " (regla R06).");
    });

    if (p.tipo_contenido === "no_generico" && s) {
      var ctx = s.tipo_contexto;
      if (ctx !== "matematico_cientifico" && ctx !== "laboral_ocupacional") {
        advertencias.push(etiqueta + "contenido no genérico en contexto «" + (ctx || "sin definir") + "» (regla R07).");
      }
    }

    var t = Number(p.tiempo_estimado);
    if (!isFinite(t) || t < 1 || t > 6) advertencias.push(etiqueta + "tiempo_estimado debe estar entre 1 y 6 minutos.");

    return { errores: errores, advertencias: advertencias };
  }

  function validarSituacion(s, tax) {
    var errores = [];
    var advertencias = [];

    if (!texto(s.id)) errores.push("La situación no tiene id.");
    if (texto(s.titulo).length < 3) errores.push("El título es obligatorio (mínimo 3 caracteres).");
    if (texto(s.contexto).length < 90) errores.push("El contexto debe presentar una situación completa (mínimo 90 caracteres).");

    var contextos = tax.contextos || [];
    if (contextos.length) {
      var ctxOk = contextos.some(function (c) { return c.id === s.tipo_contexto; });
      if (!ctxOk) errores.push("Tipo de contexto no válido: " + (s.tipo_contexto || "(vacío)") + ".");
    }

    if (texto(s.autor).length < 3) advertencias.push("Falta el nombre del docente autor (trazabilidad).");
    if (!s.preguntas || !s.preguntas.length) errores.push("La situación debe tener al menos una pregunta.");

    var vistos = {};
    (s.preguntas || []).forEach(function (p, i) {
      var r = validarPregunta(p, s, tax);
      errores = errores.concat(r.errores);
      advertencias = advertencias.concat(r.advertencias);
      var idp = texto(p.id) || ("#" + (i + 1));
      if (vistos[idp]) errores.push("El id de pregunta «" + idp + "» está repetido dentro de la situación.");
      vistos[idp] = true;
    });

    if (s.recurso && s.recurso.tipo && s.recurso.tipo !== "ninguna" && !texto(s.recurso.contenido)) {
      advertencias.push("El recurso declarado («" + s.recurso.tipo + "») no tiene contenido.");
    }

    if (s.imagen && s.imagen.datos) {
      var tamano = s.imagen.bytesFinal
        ? Math.round(s.imagen.bytesFinal / 1024)
        : Math.round((String(s.imagen.datos).length * 3) / 4 / 1024);
      if (tamano > 1536) {
        advertencias.push("La imagen pesa unos " + tamano + " KB; usa el perfil de compresión «máxima» o una figura más simple.");
      } else if (!s.imagen.comprimido && tamano > 600) {
        advertencias.push("La imagen se guardó sin recomprimir (" + tamano + " KB): revisa si con el perfil «equilibrada» queda más liviana.");
      }
      if (texto(s.imagen.nombre).length < 1) advertencias.push("La imagen no tiene nombre de archivo (dificulta la trazabilidad).");
      var marcas = s.representacion || [];
      if (marcas.indexOf("figura") === -1 && marcas.indexOf("grafica") === -1) {
        advertencias.push("La situación tiene imagen pero no declara «figura» ni «grafica» en las representaciones.");
      }
    }

    if (s.recurso && s.recurso.tipo === "ninguna" && s.imagen && s.imagen.datos) {
      advertencias.push("Hay imagen adjunta: usa el tipo de recurso «figura» o «grafica» para describirla.");
    }

    var puntaje = Math.max(0, 100 - errores.length * 12 - advertencias.length * 3);
    return { errores: errores, advertencias: advertencias, puntaje: puntaje };
  }

  function resumenCobertura(banco, tax) {
    var porCompetencia = {};
    var porCategoria = {};
    var porContexto = {};
    var porEvidencia = {};
    var porDificultad = {};
    var total = 0;
    var errores = 0;
    var advertencias = 0;

    (tax.competencias || []).forEach(function (c) { porCompetencia[c.id] = 0; });
    (tax.categorias || []).forEach(function (c) { porCategoria[c.id] = 0; });
    (tax.contextos || []).forEach(function (c) { porContexto[c.id] = 0; });
    (tax.competencias || []).forEach(function (c) {
      (c.afirmaciones || []).forEach(function (a) {
        (a.evidencias || []).forEach(function (e) { porEvidencia[e.id] = 0; });
      });
    });

    (banco.situaciones || []).forEach(function (s) {
      porContexto[s.tipo_contexto] = (porContexto[s.tipo_contexto] || 0) + 1;
      var r = validarSituacion(s, tax);
      errores += r.errores.length;
      advertencias += r.advertencias.length;
      (s.preguntas || []).forEach(function (p) {
        total++;
        porCompetencia[p.competencia] = (porCompetencia[p.competencia] || 0) + 1;
        porCategoria[p.categoria] = (porCategoria[p.categoria] || 0) + 1;
        porEvidencia[p.evidencia] = (porEvidencia[p.evidencia] || 0) + 1;
        porDificultad[p.dificultad || "sin definir"] = (porDificultad[p.dificultad || "sin definir"] || 0) + 1;
      });
    });

    var distribucion = (tax.competencias || []).map(function (c) {
      var n = porCompetencia[c.id] || 0;
      var real = total ? (n * 100) / total : 0;
      return {
        id: c.id,
        nombre: c.nombre,
        n: n,
        real: real,
        oficial: c.porcentaje,
        desviacion: real - c.porcentaje
      };
    });

    var desviaciones = [];
    if (total >= 20) {
      distribucion.forEach(function (d) {
        if (Math.abs(d.desviacion) > 8) {
          desviaciones.push("«" + d.nombre + "» está en " + d.real.toFixed(0) + " % frente al " + d.oficial + " % oficial.");
        }
      });
    }

    var evidenciasVacias = Object.keys(porEvidencia).filter(function (k) { return porEvidencia[k] === 0; });

    return {
      total: total,
      situaciones: (banco.situaciones || []).length,
      porCompetencia: porCompetencia,
      porCategoria: porCategoria,
      porContexto: porContexto,
      porEvidencia: porEvidencia,
      porDificultad: porDificultad,
      distribucion: distribucion,
      desviaciones: desviaciones,
      evidenciasVacias: evidenciasVacias,
      errores: errores,
      advertencias: advertencias
    };
  }

  return {
    LETRAS: LETRAS,
    validarPregunta: validarPregunta,
    validarSituacion: validarSituacion,
    resumenCobertura: resumenCobertura,
    competencia: competencia,
    contenidoValido: contenidoValido,
    evidenciaValida: evidenciaValida
  };
})();
