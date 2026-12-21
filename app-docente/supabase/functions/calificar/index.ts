// Edge Function: califica un intento. Único lugar con acceso a claves_pregunta.
// Despliegue: supabase functions deploy calificar --project-ref ckwhvjdicnkmiscdqwyb
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { intento_id, respuestas } = await req.json();
    if (!intento_id || !Array.isArray(respuestas)) {
      return Response.json({ error: "faltan intento_id o respuestas" }, { status: 400, headers: CORS });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: intento, error: e1 } = await admin
      .from("intentos").select("id, estado, estudiante_uid, examen_id").eq("id", intento_id).single();
    if (e1 || !intento) return Response.json({ error: "intento no encontrado" }, { status: 404, headers: CORS });
    if (intento.estado !== "en_curso") return Response.json({ error: "el intento ya fue entregado" }, { status: 409, headers: CORS });

    const ids = respuestas.map((r: any) => r.pregunta_id);
    const { data: claves, error: e2 } = await admin
      .from("claves_pregunta").select("pregunta_id, clave").in("pregunta_id", ids);
    if (e2) return Response.json({ error: e2.message }, { status: 500, headers: CORS });

    const mapa = new Map((claves ?? []).map((c: any) => [c.pregunta_id, c.clave]));
    const filas = respuestas.map((r: any) => ({
      intento_id,
      pregunta_id: r.pregunta_id,
      opcion: r.opcion ?? null,
      correcta: mapa.get(r.pregunta_id) === r.opcion,
      tiempo_ms: r.tiempo_ms ?? null
    }));

    const { error: e3 } = await admin.from("respuestas").upsert(filas, { onConflict: "intento_id,pregunta_id" });
    if (e3) return Response.json({ error: e3.message }, { status: 500, headers: CORS });

    const aciertos = filas.filter((f: any) => f.correcta).length;
    const { error: e4 } = await admin.from("intentos").update({
      estado: "entregado",
      entregado: new Date().toISOString(),
      aciertos,
      total: filas.length,
      puntaje: aciertos
    }).eq("id", intento_id);
    if (e4) return Response.json({ error: e4.message }, { status: 500, headers: CORS });

    return Response.json({ aciertos, total: filas.length, porcentaje: Math.round(100 * aciertos / filas.length) }, { headers: CORS });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500, headers: CORS });
  }
});
