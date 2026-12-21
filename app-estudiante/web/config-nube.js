/* config-nube.js — datos públicos de la nube (Supabase) para la app de estudiantes.
   La clave publicable es segura de exponer: las políticas RLS deciden qué puede
   leer o escribir cada rol. Nunca pongas aquí la clave secreta.
   Si el proyecto no responde, la app funciona igual con cuentas de este dispositivo. */
window.SABER11_SUPABASE = {
  url: "https://ckvhvjdicnkmiscdqwyb.supabase.co",
  publishableKey: "sb_publishable_4bNTNIBn5yd0m8AohAwH6A_aYJ5GvbT",
  ref: "ckvhvjdicnkmiscdqwyb",
  /* Cliente OAuth de Google (proyecto banco-saber11). Solo el ID es público;
     el secreto vive únicamente en el panel de Supabase. */
  googleClientId: "562863192100-8ehaloprtothucpflqbmlfiinspo3sft.apps.googleusercontent.com",
  /* App ID de Meta (Facebook Login). Se llena cuando exista la app en
     developers.facebook.com; sin este dato el botón no aparece. */
  facebookAppId: ""
};
