# Supabase · banco de ítems Saber 11

Proyecto: **saber11-banco** · ref `ckvhvjdicnkmiscdqwyb` · región **South America (São Paulo)**
URL API: `https://ckvhvjdicnkmiscdqwyb.supabase.co`
Clave publicable: `sb_publishable_4bNTNIBn5yd0m8AohAwH6A_aYJ5GvbT`
Clave secreta: en el panel (Settings → API Keys). **Solo para Edge Functions, nunca en el cliente.**

## Estado actual (verificado)

| Elemento | Detalle |
|---|---|
| Tablas | instituciones, cursos, usuarios, curso_estudiantes, situaciones, preguntas, claves_pregunta, examenes, examen_preguntas, intentos, respuestas, taxonomia |
| Vistas | v_items_estudiante, v_resultado_intento, v_desempeno_por_evidencia, v_cobertura_banco |
| RLS | 25 políticas activas en todas las tablas del dominio |
| Storage | bucket privado `items` (imágenes de ítems) con políticas de lectura autenticada y escritura solo staff |
| Datos migrados | **975 situaciones · 1 053 preguntas · 1 053 claves** (Matemáticas 431, Ciencias 160, Sociales 152, Lectura 122, Inglés 110) |
| Autenticación | **Supabase Auth nativo** (correo y clave). `auth.users` → trigger `tr_auth_nuevo_usuario` → fila en `public.usuarios` con rol `docente` e institución por defecto |
| Usuario activo | cuenta de correo propia del autor · rol **coordinador** |

**Prueba de seguridad ejecutada:** con la clave publicable y sin sesión, `v_items_estudiante` y `claves_pregunta` devuelven `[]`; un `INSERT` anónimo en `situaciones` responde **401** y con rol `estudiante` **403 «new row violates row-level security policy»**. La clave de cada ítem nunca llega al cliente.

## 1. Autenticación: Supabase Auth nativo

La identidad ya no se delega a Firebase: el proyecto usa **Supabase Auth** (correo + clave) y el rol se resuelve
en la base, no en el token. Migración aplicada: `supabase/migracion-auth.sql`.

| Pieza | Qué hace |
|---|---|
| Trigger `auth.tr_auth_nuevo_usuario` → `app.nuevo_usuario()` | crea la fila en `public.usuarios` con `rol = 'docente'` e `institucion_id` por defecto al registrarse |
| `public.mi_rol()` | `select rol from public.usuarios where uid = auth.uid()::text and activo` (`security definer`) |
| `public.mi_institucion()` | institución del usuario en sesión |
| `public.es_staff()` | `mi_rol() in ('docente','coordinador','admin')` |
| `public.es_coordinacion()` | `mi_rol() in ('coordinador','admin')` |

Políticas por rol (verificadas contra la base real):

| Tabla | Operación | Regla |
|---|---|---|
| `situaciones` | SELECT | abierta (`true`) |
| | INSERT | `es_staff() and autor_uid = auth.uid()::text` |
| | UPDATE / DELETE | `es_coordinacion() or autor_uid = auth.uid()::text` (UPDATE exige además `es_staff()`) |
| `preguntas` | todas | `es_staff()` |
| `claves_pregunta` | todas | `es_staff()` — el estudiante recibe `[]` |
| `usuarios` | SELECT | fila propia; coordinación lee todas |
| `instituciones` | SELECT | cualquiera |

En el cliente no hay que inyectar tokens: `createClient(url, publishableKey)` y las funciones de
`supabase.auth` (`signInWithPassword`, `signUp`, `signOut`, `getSession`) trabajan solas. El módulo
`assets/js/almacen-nube.js` expone además `perfil()`, que lee `usuarios(uid, correo, nombre, rol,
institucion_id, activo)` y lo mezcla con la sesión; la sección **Ajustes** muestra el resultado en los chips
`sesión: …` y `rol: …`.

```js
// assets/js/almacen-nube.js
await Saber11Nube.iniciarSesion("docente@colegio.edu.co", "clave");
const ses = await Saber11Nube.perfil();   // { autenticado, uid, correo, nombre, rol, institucion, activo }
await Saber11Nube.restaurarSesion();      // al arrancar la página
```

### Nota: puente con Firebase (opcional, no usado)

Si en algún momento hiciera falta reutilizar cuentas de Firebase, el camino es *Settings → Authentication →
Third-party auth → Firebase* con los claims `role: "authenticated"`, `rol` e `institucion_id`. Hoy **no está
activo** y no se necesita: todo el flujo de acceso ocurre en Supabase.

## 2. Qué lee y qué escribe cada rol

| Rol | Puede |
|---|---|
| `docente` | crear situaciones y preguntas propias en borrador o revisión; leer todo lo publicado; ver ítems sin clave de otros; crear exámenes |
| `coordinador` / `admin` | lo anterior + publicar/archivar cualquier ítem, gestionar usuarios y cursos, borrar |
| `estudiante` | leer solo los ítems publicados asignados a su examen (`v_items_estudiante`), crear su intento, registrar respuestas, ver su resultado |
| nadie en el cliente | leer `claves_pregunta` ni escribir `respuestas.correcta` |

## 3. Calificación en el servidor (Edge Function)

```ts
// supabase/functions/calificar/index.ts
import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const { intento_id, respuestas } = await req.json();
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")! // solo aquí
  );
  const ids = respuestas.map((r: any) => r.pregunta_id);
  const { data: claves } = await admin
    .from("claves_pregunta")
    .select("pregunta_id, clave")
    .in("pregunta_id", ids);

  const mapa = new Map(claves!.map((c) => [c.pregunta_id, c.clave]));
  const filas = respuestas.map((r: any) => ({
    intento_id,
    pregunta_id: r.pregunta_id,
    opcion: r.opcion,
    correcta: mapa.get(r.pregunta_id) === r.opcion,
    tiempo_ms: r.tiempo_ms ?? null
  }));
  await admin.from("respuestas").upsert(filas);

  const aciertos = filas.filter((f) => f.correcta).length;
  await admin.from("intentos")
    .update({ estado: "entregado", entregado: new Date().toISOString(),
              aciertos, total: filas.length, puntaje: aciertos })
    .eq("id", intento_id);

  return Response.json({ aciertos, total: filas.length });
});
```

La función valida además que el intento pertenezca al estudiante que llama y que esté `en_curso`.

## 4. Consultas listas para las apps

```sql
-- examen del estudiante, sin claves
select * from v_items_estudiante where situacion_id = any($1);

-- resultado global de un intento
select * from v_resultado_intento where intento_id = $1;

-- desempeño por competencia y evidencia (lo que muestra el panel docente)
select * from v_desempeno_por_evidencia where intento_id = $1;

-- cobertura del banco frente a 34 / 43 / 23
select * from v_cobertura_banco;
```

## 5. Pendientes

1. ~~Puente de identidad~~ — resuelto con Supabase Auth nativo (`supabase/migracion-auth.sql`).
2. Subir a Storage las imágenes de los ítems que aún viven solo en `imagenes/` local.
3. ~~Adaptar la app docente~~ — `almacen-nube.js` ya escribe en Supabase desde la página servida; el JSON local queda como caché.
4. App de estudiantes: PWA con `v_items_estudiante`, cola local de respuestas y entrega contra la función `calificar`.
5. Reglas de retención y aviso de privacidad (imágenes y datos de menores) antes de la primera aplicación masiva.
6. Endurecer las políticas aún permisivas de `cursos`, `examenes`, `intentos`, `respuestas` y `taxonomia` con el mismo criterio de rol (`es_staff()` / `es_coordinacion()`).

## 6. Endurecimiento y verificación de políticas (ronda 1)

Se añadieron tres defensas y se probaron con **JWTs simulados** sobre la base real:

| Prueba | Rol | Resultado |
|---|---|---|
| leer ítems publicados | estudiante | 15 filas |
| leer `claves_pregunta` | estudiante | 0 filas |
| escribir en `claves_pregunta` | estudiante | bloqueado por RLS |
| crear situación | estudiante | bloqueado por RLS |
| insertar respuesta con veredicto `correcta=true` | estudiante | bloqueado por RLS |
| calificar su propio intento (`puntaje=100`) | estudiante | bloqueado por trigger «Solo el servidor puede calificar» |
| registrar respuesta sin veredicto | estudiante | permitido |
| leer `claves_pregunta` | docente | 15 filas (necesita la justificación) |
| editar su propio borrador | docente | permitido |
| publicar | docente | bloqueado (solo coordinación/admin) |
| publicar | coordinador | permitido |
| sin `sub` en el token | anónimo | 0 filas en claves |

Defensas añadidas: (1) el cliente solo puede insertar `respuestas` con `correcta` nula; (2) trigger
`app.proteger_resultado()` impide que cualquier rol distinto de `service_role` escriba `puntaje`, `aciertos`,
`total`, `entregado` o pase el intento a `entregado/anulado/expirado`; (3) la política de actualización de
`situaciones` impide que un docente se autopublique.

## 7. Piezas listas en el repositorio

| Archivo | Para qué |
|---|---|
| `supabase/esquema.sql` | DDL completo, re-ejecutable |
| `supabase/migracion-auth.sql` | autenticación Supabase + rol por base + políticas por rol (aplicada) |
| `supabase/config-cliente.js` | URL y clave publicable |
| `supabase/INTEGRACION.md` | este documento |
| `supabase/functions/calificar/index.ts` | Edge Function que califica (desplegar con `supabase functions deploy calificar --project-ref ckwhvjdicnkmiscdqwyb`) |
| `assets/js/almacen-nube.js` | módulo cliente: `cargarBanco`, `guardarSituacion`, `eliminarSituacion`, `subirImagen`, `urlImagen`, `resultados`, `sesion` |
