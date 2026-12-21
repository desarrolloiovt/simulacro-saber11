/* energia.js — energías de práctica, al estilo Duolingo.
   Reglas (todas editables aquí):
   · Empiezas con 5 energías y el máximo es 5.
   · Cada respuesta incorrecta al calificar un simulacro resta 1 energía.
   · Si te quedas en 0, no puedes iniciar otro simulacro hasta que pasen 24 h
     desde que se agotaron; entonces vuelven las 5.
   · Si no llegas a 0 pero pasan 24 h desde la última pérdida, también vuelves a 5.
   · La energía es por cuenta: cada estudiante tiene la suya.
   · Siempre queda la práctica libre: se puede seguir estudiando sin puntos y
     sin gastar energía, para que nadie se quede sin poder practicar. */
window.Saber11Energia = (function () {
  "use strict";

  var CFG = {
    max: 5,
    perdidaPorError: 1,
    esperaMs: 24 * 60 * 60 * 1000,   // 24 horas
    permitirPracticaLibre: true
  };

  var CLAVE = "simulacro.energia.";

  function idActual() {
    var c = window.Saber11Cuenta;
    return (c && c.actual && c.actual().id) || "invitado";
  }

  function leer() {
    try {
      var v = localStorage.getItem(CLAVE + idActual());
      return v ? JSON.parse(v) : null;
    } catch (e) { return null; }
  }

  function guardar(e) {
    try { localStorage.setItem(CLAVE + idActual(), JSON.stringify(e)); } catch (err) {}
  }

  function nuevo() {
    return { valor: CFG.max, ultimaPerdida: 0, agotadoEn: 0 };
  }

  /* Estado real ahora mismo, aplicando la recarga si ya pasó el tiempo. */
  function estado() {
    var e = leer() || nuevo();
    var ahora = Date.now();
    var cambiado = false;

    if (e.valor <= 0) {
      var base = e.agotadoEn || e.ultimaPerdida || 0;
      if (base && ahora - base >= CFG.esperaMs) {
        e = nuevo(); cambiado = true;
      }
    } else if (e.valor < CFG.max && e.ultimaPerdida && ahora - e.ultimaPerdida >= CFG.esperaMs) {
      e = nuevo(); cambiado = true;
    }
    if (cambiado) guardar(e);

    var espera = 0;
    if (e.valor <= 0) {
      var desde = e.agotadoEn || e.ultimaPerdida || ahora;
      espera = Math.max(0, CFG.esperaMs - (ahora - desde));
    }
    return {
      valor: e.valor,
      max: CFG.max,
      sinEnergia: e.valor <= 0,
      esperaMs: espera,
      practicaLibre: CFG.permitirPracticaLibre
    };
  }

  /* Descuenta energía por errores. Devuelve cuánta quedó. */
  function gastar(cantidad) {
    var n = Math.max(0, Number(cantidad) || 0);
    if (!n) return estado();
    var e = leer() || nuevo();
    var antes = e.valor;
    e.valor = Math.max(0, e.valor - n * CFG.perdidaPorError);
    var ahora = Date.now();
    if (e.valor < CFG.max) e.ultimaPerdida = ahora;
    if (e.valor === 0 && antes > 0) e.agotadoEn = ahora;
    guardar(e);
    return estado();
  }

  /* Recarga completa (se usa al cambiar de cuenta o si se quiere reiniciar). */
  function recargar() { guardar(nuevo()); return estado(); }

  /* Suma energías sueltas, por ejemplo al ver un anuncio. Tope: el máximo. */
  function recuperar(cantidad) {
    var n = Math.max(0, Number(cantidad) || 0);
    if (!n) return estado();
    var e = leer() || nuevo();
    e.valor = Math.min(CFG.max, e.valor + n);
    if (e.valor > 0) e.agotadoEn = 0;
    guardar(e);
    return estado();
  }

  function textoEspera(ms) {
    if (ms <= 0) return "disponible";
    var total = Math.max(0, Math.round(ms / 60000));
    var h = Math.floor(total / 60);
    var m = total % 60;
    if (h > 0) return h + " h " + (m < 10 ? "0" + m : m) + " min";
    return m + " min";
  }

  function borrar() { try { localStorage.removeItem(CLAVE + idActual()); } catch (e) {} }

  return {
    config: CFG,
    estado: estado,
    gastar: gastar,
    recuperar: recuperar,
    recargar: recargar,
    textoEspera: textoEspera,
    borrar: borrar
  };
})();
