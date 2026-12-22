-- migracion-banco-publico.sql
-- Deja el banco de preguntas EN SUPABASE como fuente de verdad de la app del
-- estudiante. La app se usa como invitado (sin iniciar sesión), así que la
-- lectura tiene que quedar abierta al rol `anon`; la escritura, no.
--
-- Cómo se usa:
--   1. Ejecutar este archivo en el editor SQL de Supabase.
--   2. Publicar el banco con  simulacro-estudiante/herramientas/publicar-banco.py
--   3. La app lee  GET /rest/v1/banco_publicado?id=eq.1&select=banco,actualizado
--      y guarda la copia en el teléfono; si no hay internet usa la que trae
--      dentro (banco-seed.js). Así se pueden corregir o agregar preguntas SIN
--      publicar una versión nueva de la app.

create table if not exists public.banco_publicado (
  id integer primary key default 1 check (id = 1),
  version integer not null default 0,
  actualizado timestamptz not null default now(),
  preguntas_total integer,
  situaciones_total integer,
  banco jsonb not null
);

comment on table public.banco_publicado is
  'Una sola fila (id=1) con el banco de preguntas completo en JSON, tal como lo consume la app.';

alter table public.banco_publicado enable row level security;

-- Lectura pública: la app funciona sin cuenta.
drop policy if exists p_banco_lectura_publica on public.banco_publicado;
create policy p_banco_lectura_publica on public.banco_publicado
  for select to anon, authenticated using (true);

-- Escritura solo con sesión iniciada (docentes) o con la clave de servicio.
drop policy if exists p_banco_escritura on public.banco_publicado;
create policy p_banco_escritura on public.banco_publicado
  for insert to authenticated with check (true);
drop policy if exists p_banco_actualizacion on public.banco_publicado;
create policy p_banco_actualizacion on public.banco_publicado
  for update to authenticated using (true) with check (true);

-- Las tablas normalizadas (situaciones / preguntas / taxonomia) siguen siendo
-- del editor docente. Para que la app también pueda leerlas sin sesión:
drop policy if exists p_situaciones_lectura_publica on public.situaciones;
create policy p_situaciones_lectura_publica on public.situaciones
  for select to anon using (estado = 'publicada');

drop policy if exists p_preguntas_lectura_publica on public.preguntas;
create policy p_preguntas_lectura_publica on public.preguntas
  for select to anon using (true);

drop policy if exists p_taxonomia_lectura_publica on public.taxonomia;
create policy p_taxonomia_lectura_publica on public.taxonomia
  for select to anon using (true);

-- Aviso: la respuesta correcta (clave) viaja al teléfono porque la app explica
-- en el momento. No es un examen oficial, así que no hay nada que proteger;
-- si algún día se quiere ocultar, hay que mover la calificación al servidor.
