-- migracion-reportes.sql — reportes de preguntas con problemas (Sandbox Saber 11)
-- Ejecutar en el proyecto de Supabase cuando esté disponible:
--   psql "postgresql://..." -f migracion-reportes.sql
-- o pegar en SQL Editor del panel.
--
-- Qué hace: guarda cada reporte que envían los estudiantes desde la app, sin
-- permitir que un estudiante lea los de otros ni que los modifique.

create table if not exists public.reportes (
  id            uuid primary key default gen_random_uuid(),
  situacion_id  text not null,
  pregunta_id   text not null,
  area          text,
  grado         smallint,
  motivo        text not null check (char_length(trim(motivo)) >= 5),
  comentario    text,
  cuenta        text,                      -- correo de quien reporta, o "invitado"
  version       text,                      -- versión de la app que envió el reporte
  creado_en     timestamptz not null default now(),
  revisado      boolean not null default false,
  nota          text                       -- corrección aplicada por el docente
);

create index if not exists reportes_creado_en_idx on public.reportes (creado_en desc);
create index if not exists reportes_pregunta_idx on public.reportes (situacion_id, pregunta_id);

alter table public.reportes enable row level security;

-- Cualquier visitante (clave publicable, sin cuenta) puede ENVIAR un reporte.
drop policy if exists p_reportes_insert on public.reportes;
create policy p_reportes_insert on public.reportes
  for insert to anon, authenticated
  with check (
    char_length(trim(situacion_id)) > 0
    and char_length(trim(pregunta_id)) > 0
    and char_length(trim(motivo)) >= 5
    and char_length(coalesce(comentario, '')) <= 1000
  );

-- Solo el personal (docente, coordinador o admin) puede leerlos y marcarlos.
drop policy if exists p_reportes_staff_lee on public.reportes;
create policy p_reportes_staff_lee on public.reportes
  for select to authenticated
  using (public.es_staff());

drop policy if exists p_reportes_staff_gestiona on public.reportes;
create policy p_reportes_staff_gestiona on public.reportes
  for update to authenticated
  using (public.es_staff())
  with check (public.es_staff());

-- Vista cómoda para revisar los reportes junto con el texto de la pregunta.
create or replace view public.v_reportes as
select r.id, r.creado_en, r.area, r.grado, r.situacion_id, r.pregunta_id,
       r.motivo, r.comentario, r.cuenta, r.version, r.revisado, r.nota,
       s.titulo as situacion_titulo,
       p.enunciado,
       p.opcion_a, p.opcion_b, p.opcion_c, p.opcion_d,
       c.clave
  from public.reportes r
  left join public.situaciones s on s.id_externo = r.situacion_id
  left join public.preguntas p on p.situacion_id = s.id and p.orden = 1
  left join public.claves_pregunta c on c.pregunta_id = p.id
 order by r.creado_en desc;
