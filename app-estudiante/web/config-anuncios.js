/* config-anuncios.js — publicidad de la app de estudiantes.
   Para activarla: crea la cuenta de AdSense con tu correo, añade el sitio
   https://banco-saber11.web.app, crea una unidad de anuncios de tipo
   «Anuncios de display» y copia aquí el ID de editor (ca-pub-…) y el ID de
   la unidad. Mientras estén vacíos no se muestra publicidad real.

   Nota importante: la app la usan estudiantes, muchos menores de edad.
   Por eso los anuncios se piden como NO personalizados y nunca se muestra
   publicidad dentro del APK. */
window.SABER11_ANUNCIOS = {
  habilitado: true,
  adsenseClientId: "ca-pub-1125353582751270",  // cuenta de editor desarrolloiovt@gmail.com
  adsenseSlot: "",          // p. ej. "1234567890"
  cadaCuantasPreguntas: 4,  // un anuncio después de cada 4.ª pregunta
  anunciosNoPersonalizados: true,
  /* En este equipo se muestra un recuadro de prueba para revisar el ritmo */
  mostrarMarcadorLocal: true
};
