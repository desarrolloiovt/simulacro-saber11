/* banco-carga.js — de dónde salen las preguntas de la app.

   Orden de preferencia:
     1. el banco publicado en Supabase (tabla banco_publicado)
     2. la copia que se descargó antes y quedó guardada en el teléfono
     3. el banco semilla que viaja dentro de la app (banco-seed.js)

   Se ejecuta ANTES de app.js y deja el resultado en window.SABER11_BANCO_SEED,
   así que el resto de la app no cambia: si el banco remoto es más nuevo, se
   guarda y se recarga una sola vez para arrancar con él. Sin internet, o si
   Supabase no responde, se sigue con la copia local sin avisar de nada. */
(function () {
  "use strict";

  var CLAVE_CACHE = "simulacro.banco.v1";
  var CLAVE_RECARGA = "simulacro.banco.recargado";
  var semilla = window.SABER11_BANCO_SEED || { version: 0, situaciones: [] };

  function versionDe(b) { return (b && Number(b.version)) || 0; }

  function leerCache() {
    try { var s = localStorage.getItem(CLAVE_CACHE); return s ? JSON.parse(s) : null; }
    catch (e) { return null; }
  }

  /* 1 y 2: la copia local manda sobre la semilla si es más nueva. */
  var cache = leerCache();
  if (cache && cache.situaciones && cache.situaciones.length &&
      versionDe(cache) > versionDe(semilla)) {
    window.SABER11_BANCO_SEED = cache;
  }

  /* 3: intentar traer el banco publicado. */
  var CFG = window.SABER11_SUPABASE || {};
  if (!CFG.url || !CFG.publishableKey) return;
  if (!window.fetch || !navigator.onLine) return;

  var url = CFG.url.replace(/\/$/, "") +
    "/rest/v1/banco_publicado?id=eq.1&select=banco,version,actualizado";

  fetch(url, {
    headers: { apikey: CFG.publishableKey, Authorization: "Bearer " + CFG.publishableKey }
  })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (filas) {
      var fila = filas && filas[0];
      var banco = fila && fila.banco;
      if (!banco || !banco.situaciones || !banco.situaciones.length) return;
      if (versionDe(banco) <= versionDe(window.SABER11_BANCO_SEED)) return;
      try { localStorage.setItem(CLAVE_CACHE, JSON.stringify(banco)); } catch (e) {}
      try {
        if (!sessionStorage.getItem(CLAVE_RECARGA)) {
          sessionStorage.setItem(CLAVE_RECARGA, "1");
          location.reload();
        }
      } catch (e) { /* sin recarga: la próxima vez que abra ya usará la copia */ }
    })
    .catch(function () { /* sin red o sin tabla: se sigue con lo local */ });
})();
