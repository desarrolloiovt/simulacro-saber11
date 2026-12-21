/* Configuración del cliente Supabase — Plataforma Saber 11
   La clave publicable es segura de exponer: RLS decide qué puede leer cada rol.
   NUNCA pongas aquí la clave sb_secret_ (solo vive en las Edge Functions). */
window.SABER11_SUPABASE = {
  url: "https://ckvhvjdicnkmiscdqwyb.supabase.co",
  publishableKey: "sb_publishable_4bNTNIBn5yd0m8AohAwH6A_aYJ5GvbT",
  region: "southamerica-east1 (São Paulo)",
  ref: "ckvhvjdicnkmiscdqwyb",
  bucketItems: "items",
  // Claims que debe emitir Firebase Auth en el ID token
  claims: ["sub", "role", "rol", "institucion_id"]
};
