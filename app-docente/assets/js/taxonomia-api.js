/* taxonomia-api.js — acceso a la taxonomía ICFES de las cinco pruebas (ventana.Saber11Tax)
   Los datos viven en taxonomia.js (window.SABER11_TAXONOMIA.pruebas). */
window.Saber11Tax = (function () {
  "use strict";

  function datos() {
    return window.SABER11_TAXONOMIA || { pruebas: [] };
  }

  function pruebas() {
    return datos().pruebas || [];
  }

  function prueba(id) {
    var lista = pruebas();
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].id === id) return lista[i];
    }
    return null;
  }

  function pruebaPorDefecto() {
    var cfg = window.SABER11_CONFIG || {};
    return prueba(cfg.pruebaPorDefecto) || pruebas()[0] || null;
  }

  function idPrueba(valor) {
    if (valor && prueba(valor)) return valor;
    var def = pruebaPorDefecto();
    return def ? def.id : null;
  }

  function competencias(pid) { var p = prueba(idPrueba(pid)); return (p && p.competencias) || []; }
  function categorias(pid) { var p = prueba(idPrueba(pid)); return (p && p.categorias) || []; }
  function contextos(pid) { var p = prueba(idPrueba(pid)); return (p && p.contextos) || []; }

  function categoriasEtiqueta(pid) {
    var p = prueba(idPrueba(pid));
    return (p && p.categorias_etiqueta) || "Contenido";
  }

  function competencia(pid, cid) {
    var lista = competencias(pid);
    for (var i = 0; i < lista.length; i++) if (lista[i].id === cid) return lista[i];
    return null;
  }

  function categoria(pid, cid) {
    var lista = categorias(pid);
    for (var i = 0; i < lista.length; i++) if (lista[i].id === cid) return lista[i];
    return null;
  }

  function contexto(pid, xid) {
    var lista = contextos(pid);
    for (var i = 0; i < lista.length; i++) if (lista[i].id === xid) return lista[i];
    return null;
  }

  function afirmaciones(pid, cid) {
    var c = competencia(pid, cid);
    return (c && c.afirmaciones) || [];
  }

  function todasEvidencias(pid) {
    var salida = [];
    competencias(pid).forEach(function (c) {
      (c.afirmaciones || []).forEach(function (a) {
        (a.evidencias || []).forEach(function (e) {
          salida.push({ id: String(e.id), texto: e.texto, competencia: c.id, afirmacion: String(a.id), afirmacionTexto: a.texto });
        });
      });
    });
    return salida;
  }

  function evidenciasDe(pid, cid) {
    return todasEvidencias(pid).filter(function (e) { return e.competencia === cid; });
  }

  function evidencia(pid, eid) {
    var lista = todasEvidencias(pid);
    for (var i = 0; i < lista.length; i++) if (String(lista[i].id) === String(eid)) return lista[i];
    return null;
  }

  /* Busca en todas las pruebas: sirve para mostrar nombres sin conocer la prueba del ítem */
  function nombre(de, id) {
    var campo = de === "competencias" ? "competencias" : de === "categorias" ? "categorias" : "contextos";
    var lista = pruebas();
    for (var i = 0; i < lista.length; i++) {
      var items = lista[i][campo] || [];
      for (var j = 0; j < items.length; j++) {
        if (items[j].id === id) return items[j].nombre;
      }
    }
    return id || "—";
  }

  function nombrePrueba(id) {
    var p = prueba(id);
    return p ? p.nombre : (id || "—");
  }

  function opcionesPrueba() {
    return pruebas().map(function (p) { return { id: p.id, nombre: p.nombre }; });
  }

  return {
    pruebas: pruebas,
    prueba: prueba,
    pruebaPorDefecto: pruebaPorDefecto,
    idPrueba: idPrueba,
    competencias: competencias,
    categorias: categorias,
    contextos: contextos,
    categoriasEtiqueta: categoriasEtiqueta,
    competencia: competencia,
    categoria: categoria,
    contexto: contexto,
    afirmaciones: afirmaciones,
    todasEvidencias: todasEvidencias,
    evidenciasDe: evidenciasDe,
    evidencia: evidencia,
    nombre: nombre,
    nombrePrueba: nombrePrueba,
    opcionesPrueba: opcionesPrueba
  };
})();
