/* anuncios.js — espacios publicitarios de la app de estudiantes.
   Reglas que respeta este módulo:
   · Nunca interrumpe un simulacro: el anuncio es un bloque más de la pantalla,
     no una ventana que tape la pregunta ni un temporizador.
   · Nunca se muestra publicidad dentro del APK (protocolo file:): las políticas
     de AdSense no permiten anuncios en vistas que no son navegador.
   · Se piden anuncios NO personalizados, porque la app la usan menores.
   · Si no hay ID de editor configurado, no se inventa nada: en el equipo local
     se muestra un recuadro de prueba y en el sitio público no se muestra nada. */
window.Saber11Anuncios = (function () {
  "use strict";

  var CFG = window.SABER11_ANUNCIOS || {};
  var scriptCargado = false;
  var contador = 0;

  function configurado() { return !!(CFG.adsenseClientId && CFG.adsenseSlot); }
  function esArchivoLocal() { return location.protocol === "file:"; }
  function esEquipoLocal() { return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname || ""); }

  function activo() {
    if (!CFG.habilitado) return false;
    if (esArchivoLocal()) return false;                       // APK: sin anuncios
    if (configurado()) return true;
    return !!(CFG.mostrarMarcadorLocal && esEquipoLocal());    // solo para revisar
  }

  function frase() { return Number(CFG.cadaCuantasPreguntas) || 4; }

  /* ¿Toca anuncio después de esta pregunta? (num es 1, 2, 3…) */
  function tocaDespuesDe(num, total) {
    if (!activo()) return false;
    if (!num || num >= total) return false;
    return num % frase() === 0;
  }

  /* HTML de un bloque publicitario listo para insertar. */
  function bloque(etiqueta) {
    var id = "anuncio-" + (++contador);
    var html = ['<div class="tarjeta anuncio">'];
    html.push('<div class="anuncio-etiqueta">Publicidad</div>');
    if (configurado()) {
      html.push('<div class="anuncio-caja" id="' + id + '">' +
        '<ins class="adsbygoogle" style="display:block" ' +
        'data-ad-client="' + escapar(CFG.adsenseClientId) + '" ' +
        'data-ad-slot="' + escapar(CFG.adsenseSlot) + '" ' +
        'data-ad-format="auto" data-full-width-responsive="true"></ins></div>');
    } else {
      html.push('<div class="anuncio-caja anuncio-prueba" id="' + id + '">' +
        '<span>' + escapar(etiqueta || "espacio reservado para el anuncio") + "</span></div>");
    }
    html.push("</div>");
    return html.join("");
  }

  /* Carga el script de AdSense (una sola vez) y pinta las unidades presentes. */
  function montar() {
    if (!configurado() || esArchivoLocal()) return;
    var unidades = document.querySelectorAll(".adsbygoogle:not([data-adsbygoogle-status])");
    if (!unidades.length) return;
    if (!scriptCargado) {
      var s = document.createElement("script");
      s.async = true;
      s.crossOrigin = "anonymous";
      s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
        encodeURIComponent(CFG.adsenseClientId);
      document.head.appendChild(s);
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({
          google_ad_client: CFG.adsenseClientId,
          enable_page_level_ads: false
        });
      } catch (e) { /* si el bloqueador de anuncios lo impide, se sigue igual */ }
      scriptCargado = true;
    }
    for (var i = 0; i < unidades.length; i++) {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push(
          CFG.anunciosNoPersonalizados ? { nonPersonalizedAds: true } : {}
        );
      } catch (e) { /* ignorar */ }
    }
  }

  function escapar(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  return {
    activo: activo,
    configurado: configurado,
    tocaDespuesDe: tocaDespuesDe,
    bloque: bloque,
    montar: montar,
    cadaCuantasPreguntas: frase
  };
})();
