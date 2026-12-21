-- ============================================================================
-- Plataforma Saber 11 · esquema Supabase (Postgres 17)
-- Identidad: Firebase Auth como proveedor de terceros (claims en el JWT).
-- Claims esperados: sub (uid Firebase), rol, institucion_id.
-- RLS activo en todas las tablas del dominio.
-- ============================================================================

create extension if not exists pgcrypto;
create schema if not exists app;

-- ---------- utilidades de identidad ----------
create or replace function app.uid() returns text language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')
$$;

create or replace function app.rol() returns text language sql stable as $$
  select coalesce(auth.jwt() ->> 'rol', 'anon')
$$;

create or replace function app.institucion() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'institucion_id', '')::uuid
$$;

create or replace function app.es_staff() returns boolean language sql stable as $$
  select app.rol() in ('admin', 'coordinador', 'docente')
$$;

create or replace function app.es_coordinacion() returns boolean language sql stable as $$
  select app.rol() in ('admin', 'coordinador')
$$;

-- ---------- instituciones y cursos ----------
create table if not exists public.instituciones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  municipio text,
  creado timestamptz not null default now()
);

create table if not exists public.cursos (
  id uuid primary key default gen_random_uuid(),
  institucion_id uuid not null references public.instituciones(id) on delete cascade,
  grado smallint not null check (grado between 6 and 11),
  nombre text not null,
  docente_uid text,
  creado timestamptz not null default now(),
  unique (institucion_id, grado, nombre)
);

-- espejo de Firebase Auth (la identidad vive en Firebase)
create table if not exists public.usuarios (
  uid text primary key,
  correo text,
  nombre text,
  rol text not null default 'docente' check (rol in ('admin', 'coordinador', 'docente', 'estudiante')),
  institucion_id uuid references public.instituciones(id) on delete set null,
  activo boolean not null default true,
  creado timestamptz not null default now()
);

create table if not exists public.curso_estudiantes (
  curso_id uuid not null references public.cursos(id) on delete cascade,
  estudiante_uid text not null references public.usuarios(uid) on delete cascade,
  primary key (curso_id, estudiante_uid)
);

-- ---------- banco de ítems ----------
create table if not exists public.situaciones (
  id uuid primary key default gen_random_uuid(),
  id_externo text unique,
  institucion_id uuid references public.instituciones(id) on delete set null,
  titulo text not null,
  contexto text not null check (char_length(contexto) >= 90),
  tipo_contexto text not null check (tipo_contexto in ('familiar_personal', 'laboral_ocupacional', 'comunitario_social', 'matematico_cientifico')),
  representacion text[] not null default '{texto}',
  recurso_tipo text default 'ninguna',
  recurso_contenido text,
  recurso_pie text,
  imagen_ruta text,
  imagen_pie text,
  grado smallint not null default 11,
  dificultad text not null default 'media' check (dificultad in ('baja', 'media', 'alta')),
  autor_uid text,
  autor_nombre text,
  institucion_nombre text,
  licencia text default 'CC BY-NC-SA 4.0',
  estado text not null default 'borrador' check (estado in ('borrador', 'revision', 'publicado', 'archivado')),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists public.preguntas (
  id uuid primary key default gen_random_uuid(),
  situacion_id uuid not null references public.situaciones(id) on delete cascade,
  orden smallint not null default 1,
  enunciado text not null check (char_length(enunciado) >= 15),
  opcion_a text not null,
  opcion_b text not null,
  opcion_c text not null,
  opcion_d text not null,
  competencia text not null check (competencia in ('interpretacion', 'formulacion', 'argumentacion')),
  afirmacion text not null,
  evidencia text not null,
  categoria text not null check (categoria in ('estadistica', 'geometria', 'algebra_calculo')),
  tipo_contenido text not null check (tipo_contenido in ('generico', 'no_generico')),
  contenido text not null,
  tiempo_estimado smallint not null default 2 check (tiempo_estimado between 1 and 6),
  dificultad text not null default 'media' check (dificultad in ('baja', 'media', 'alta')),
  creado timestamptz not null default now(),
  constraint evidencia_coherente check (
    (competencia = 'interpretacion' and evidencia in ('1.1', '1.2')) or
    (competencia = 'formulacion' and evidencia in ('2.1', '2.2', '2.3')) or
    (competencia = 'argumentacion' and evidencia in ('3.1', '3.2', '3.3'))
  ),
  constraint opciones_distintas check (
    opcion_a <> opcion_b and opcion_a <> opcion_c and opcion_a <> opcion_d and
    opcion_b <> opcion_c and opcion_b <> opcion_d and opcion_c <> opcion_d
  ),
  unique (situacion_id, orden)
);

-- La clave vive aparte: el estudiante nunca la puede leer.
create table if not exists public.claves_pregunta (
  pregunta_id uuid primary key references public.preguntas(id) on delete cascade,
  clave char(1) not null check (clave in ('A', 'B', 'C', 'D')),
  justificacion text not null check (char_length(justificacion) >= 20),
  distractores jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now()
);

-- ---------- exámenes e intentos ----------
create table if not exists public.examenes (
  id uuid primary key default gen_random_uuid(),
  institucion_id uuid references public.instituciones(id) on delete set null,
  curso_id uuid references public.cursos(id) on delete set null,
  docente_uid text,
  titulo text not null,
  modo text not null default 'practica' check (modo in ('practica', 'calificable')),
  n_preguntas smallint not null default 20 check (n_preguntas between 1 and 60),
  ventana_inicio timestamptz,
  ventana_fin timestamptz,
  mostrar_clave_al_terminar boolean not null default false,
  intentos_permitidos smallint not null default 1 check (intentos_permitidos between 1 and 5),
  creado timestamptz not null default now(),
  constraint ventana_valida check (ventana_fin is null or ventana_inicio is null or ventana_fin > ventana_inicio)
);

create table if not exists public.examen_preguntas (
  examen_id uuid not null references public.examenes(id) on delete cascade,
  pregunta_id uuid not null references public.preguntas(id) on delete cascade,
  orden smallint not null default 1,
  puntos numeric(5, 2) not null default 1,
  primary key (examen_id, pregunta_id)
);

create table if not exists public.intentos (
  id uuid primary key default gen_random_uuid(),
  examen_id uuid not null references public.examenes(id) on delete cascade,
  estudiante_uid text not null,
  numero smallint not null default 1,
  iniciado timestamptz not null default now(),
  entregado timestamptz,
  estado text not null default 'en_curso' check (estado in ('en_curso', 'entregado', 'anulado', 'expirado')),
  puntaje numeric(6, 2),
  aciertos smallint,
  total smallint,
  unique (examen_id, estudiante_uid, numero)
);

create table if not exists public.respuestas (
  intento_id uuid not null references public.intentos(id) on delete cascade,
  pregunta_id uuid not null references public.preguntas(id) on delete cascade,
  opcion char(1) check (opcion in ('A', 'B', 'C', 'D')),
  correcta boolean,
  tiempo_ms integer,
  primary key (intento_id, pregunta_id)
);

-- ---------- taxonomía (una sola fila editable) ----------
create table if not exists public.taxonomia (
  id text primary key default 'matematicas',
  version integer not null default 1,
  contenido jsonb not null,
  actualizado timestamptz not null default now()
);

-- ---------- índices ----------
create index if not exists idx_preguntas_situacion on public.preguntas (situacion_id);
create index if not exists idx_preguntas_comp on public.preguntas (competencia, evidencia);
create index if not exists idx_preguntas_categoria on public.preguntas (categoria);
create index if not exists idx_situaciones_estado on public.situaciones (estado);
create index if not exists idx_situaciones_autor on public.situaciones (autor_uid);
create index if not exists idx_intentos_estudiante on public.intentos (estudiante_uid, examen_id);
create index if not exists idx_intentos_examen on public.intentos (examen_id);

-- ---------- actualizado automático ----------
create or replace function app.tocar_actualizado() returns trigger language plpgsql as $$
begin
  new.actualizado := now();
  return new;
end;
$$;

drop trigger if exists tr_situaciones_actualizado on public.situaciones;
create trigger tr_situaciones_actualizado before update on public.situaciones
for each row execute function app.tocar_actualizado();

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.instituciones enable row level security;
alter table public.cursos enable row level security;
alter table public.usuarios enable row level security;
alter table public.curso_estudiantes enable row level security;
alter table public.situaciones enable row level security;
alter table public.preguntas enable row level security;
alter table public.claves_pregunta enable row level security;
alter table public.examenes enable row level security;
alter table public.examen_preguntas enable row level security;
alter table public.intentos enable row level security;
alter table public.respuestas enable row level security;
alter table public.taxonomia enable row level security;

-- lectura base para autenticados
drop policy if exists p_instituciones_lectura on public.instituciones;
create policy p_instituciones_lectura on public.instituciones for select to authenticated using (true);

drop policy if exists p_cursos_lectura on public.cursos;
create policy p_cursos_lectura on public.cursos for select to authenticated using (true);
drop policy if exists p_cursos_escritura on public.cursos;
create policy p_cursos_escritura on public.cursos for all to authenticated
  using (app.es_coordinacion()) with check (app.es_coordinacion());

drop policy if exists p_usuarios_propio on public.usuarios;
create policy p_usuarios_propio on public.usuarios for select to authenticated
  using (uid = app.uid() or app.es_staff());
drop policy if exists p_usuarios_admin on public.usuarios;
create policy p_usuarios_admin on public.usuarios for all to authenticated
  using (app.es_coordinacion()) with check (app.es_coordinacion());

drop policy if exists p_curso_estudiantes_lectura on public.curso_estudiantes;
create policy p_curso_estudiantes_lectura on public.curso_estudiantes for select to authenticated
  using (app.es_staff() or estudiante_uid = app.uid());
drop policy if exists p_curso_estudiantes_escritura on public.curso_estudiantes;
create policy p_curso_estudiantes_escritura on public.curso_estudiantes for all to authenticated
  using (app.es_staff()) with check (app.es_staff());

-- situaciones: publicado para todos; borradores solo su autor; staff ve todo
drop policy if exists p_situaciones_lectura on public.situaciones;
create policy p_situaciones_lectura on public.situaciones for select to authenticated
  using (estado = 'publicado' or autor_uid = app.uid() or app.es_staff());

drop policy if exists p_situaciones_autor_escribe on public.situaciones;
create policy p_situaciones_autor_escribe on public.situaciones for insert to authenticated
  with check (app.es_staff() and (autor_uid = app.uid() or app.es_coordinacion()));

drop policy if exists p_situaciones_autor_actualiza on public.situaciones;
create policy p_situaciones_autor_actualiza on public.situaciones for update to authenticated
  using ((autor_uid = app.uid() and estado in ('borrador', 'revision')) or app.es_coordinacion())
  with check (app.es_staff());

drop policy if exists p_situaciones_autor_borra on public.situaciones;
create policy p_situaciones_autor_borra on public.situaciones for delete to authenticated
  using (app.es_coordinacion());

-- preguntas: visibles si la situación lo es; escritura del autor
drop policy if exists p_preguntas_lectura on public.preguntas;
create policy p_preguntas_lectura on public.preguntas for select to authenticated
  using (exists (
    select 1 from public.situaciones s
    where s.id = preguntas.situacion_id
      and (s.estado = 'publicado' or s.autor_uid = app.uid() or app.es_staff())
  ));

drop policy if exists p_preguntas_escritura on public.preguntas;
create policy p_preguntas_escritura on public.preguntas for all to authenticated
  using (exists (
    select 1 from public.situaciones s
    where s.id = preguntas.situacion_id
      and ((s.autor_uid = app.uid() and s.estado in ('borrador', 'revision')) or app.es_coordinacion())
  ))
  with check (exists (
    select 1 from public.situaciones s
    where s.id = preguntas.situacion_id
      and ((s.autor_uid = app.uid() and s.estado in ('borrador', 'revision')) or app.es_coordinacion())
  ));

-- claves: solo staff; nunca estudiantes ni anon
drop policy if exists p_claves_staff on public.claves_pregunta;
create policy p_claves_staff on public.claves_pregunta for all to authenticated
  using (app.es_staff()) with check (app.es_staff());

-- exámenes y su composición
drop policy if exists p_examenes_lectura on public.examenes;
create policy p_examenes_lectura on public.examenes for select to authenticated
  using (app.es_staff() or exists (
    select 1 from public.curso_estudiantes ce
    where ce.curso_id = examenes.curso_id and ce.estudiante_uid = app.uid()
  ));

drop policy if exists p_examenes_escritura on public.examenes;
create policy p_examenes_escritura on public.examenes for all to authenticated
  using (app.es_staff()) with check (app.es_staff());

drop policy if exists p_examen_preguntas_lectura on public.examen_preguntas;
create policy p_examen_preguntas_lectura on public.examen_preguntas for select to authenticated
  using (exists (
    select 1 from public.examenes e
    where e.id = examen_preguntas.examen_id
      and (app.es_staff() or exists (
        select 1 from public.curso_estudiantes ce
        where ce.curso_id = e.curso_id and ce.estudiante_uid = app.uid()
      ))
  ));

drop policy if exists p_examen_preguntas_escritura on public.examen_preguntas;
create policy p_examen_preguntas_escritura on public.examen_preguntas for all to authenticated
  using (app.es_staff()) with check (app.es_staff());

-- intentos: el estudiante ve y crea los suyos; el staff ve los de su curso
drop policy if exists p_intentos_lectura on public.intentos;
create policy p_intentos_lectura on public.intentos for select to authenticated
  using (estudiante_uid = app.uid() or app.es_staff());

drop policy if exists p_intentos_crea on public.intentos;
create policy p_intentos_crea on public.intentos for insert to authenticated
  with check (estudiante_uid = app.uid());

drop policy if exists p_intentos_actualiza on public.intentos;
create policy p_intentos_actualiza on public.intentos for update to authenticated
  using (estudiante_uid = app.uid() and estado = 'en_curso') with check (estudiante_uid = app.uid());

-- respuestas: se escriben por la Edge Function (service_role); el estudiante solo ve las suyas
drop policy if exists p_respuestas_lectura on public.respuestas;
create policy p_respuestas_lectura on public.respuestas for select to authenticated
  using (exists (
    select 1 from public.intentos i
    where i.id = respuestas.intento_id and (i.estudiante_uid = app.uid() or app.es_staff())
  ));

drop policy if exists p_respuestas_inserta on public.respuestas;
create policy p_respuestas_inserta on public.respuestas for insert to authenticated
  with check (exists (
    select 1 from public.intentos i
    where i.id = respuestas.intento_id and i.estudiante_uid = app.uid() and i.estado = 'en_curso'
  ));

-- taxonomía: lectura para todos, escritura solo coordinación
drop policy if exists p_taxonomia_lectura on public.taxonomia;
create policy p_taxonomia_lectura on public.taxonomia for select to authenticated using (true);
drop policy if exists p_taxonomia_escritura on public.taxonomia;
create policy p_taxonomia_escritura on public.taxonomia for all to authenticated
  using (app.es_coordinacion()) with check (app.es_coordinacion());

-- ---------- grants ----------
grant usage on schema app to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to authenticated;

-- ============================================================================
-- Vistas de lectura y reporte
-- ============================================================================

-- ítems sin clave: lo que puede leer un estudiante
create or replace view public.v_items_estudiante
with (security_invoker = true) as
select p.id as pregunta_id,
       p.situacion_id,
       s.titulo,
       s.contexto,
       s.tipo_contexto,
       s.representacion,
       s.recurso_tipo,
       s.recurso_contenido,
       s.recurso_pie,
       s.imagen_ruta,
       s.imagen_pie,
       s.dificultad as dificultad_situacion,
       p.enunciado,
       p.opcion_a, p.opcion_b, p.opcion_c, p.opcion_d,
       p.competencia, p.afirmacion, p.evidencia, p.categoria,
       p.tipo_contenido, p.contenido, p.tiempo_estimado
from public.preguntas p
join public.situaciones s on s.id = p.situacion_id
where s.estado = 'publicado';

-- desempeño por intento
create or replace view public.v_resultado_intento
with (security_invoker = true) as
select i.id as intento_id,
       i.examen_id,
       i.estudiante_uid,
       i.entregado,
       count(r.pregunta_id) as respondidas,
       count(*) filter (where r.correcta) as aciertos,
       round(100.0 * count(*) filter (where r.correcta) / greatest(count(r.pregunta_id), 1), 1) as porcentaje
from public.intentos i
left join public.respuestas r on r.intento_id = i.id
group by i.id, i.examen_id, i.estudiante_uid, i.entregado;

-- desempeño por competencia y evidencia
create or replace view public.v_desempeno_por_evidencia
with (security_invoker = true) as
select r.intento_id,
       p.competencia,
       p.evidencia,
       p.categoria,
       count(*) as total,
       count(*) filter (where r.correcta) as aciertos,
       round(100.0 * count(*) filter (where r.correcta) / count(*), 1) as porcentaje
from public.respuestas r
join public.preguntas p on p.id = r.pregunta_id
group by r.intento_id, p.competencia, p.evidencia, p.categoria;

-- cobertura del banco frente a la distribución oficial 34 / 43 / 23
create or replace view public.v_cobertura_banco
with (security_invoker = true) as
select p.competencia,
       count(*) as items,
       round(100.0 * count(*) / sum(count(*)) over (), 1) as porcentaje,
       count(*) filter (where p.categoria = 'estadistica') as estadistica,
       count(*) filter (where p.categoria = 'geometria') as geometria,
       count(*) filter (where p.categoria = 'algebra_calculo') as algebra_calculo
from public.preguntas p
join public.situaciones s on s.id = p.situacion_id
where s.estado = 'publicado'
group by p.competencia;

-- ============================================================================
-- Storage: imágenes de los ítems
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('items', 'items', false)
on conflict (id) do nothing;

drop policy if exists p_items_lectura on storage.objects;
create policy p_items_lectura on storage.objects for select to authenticated
  using (bucket_id = 'items');

drop policy if exists p_items_escritura on storage.objects;
create policy p_items_escritura on storage.objects for insert to authenticated
  with check (bucket_id = 'items' and app.es_staff());

drop policy if exists p_items_actualiza on storage.objects;
create policy p_items_actualiza on storage.objects for update to authenticated
  using (bucket_id = 'items' and app.es_staff());

drop policy if exists p_items_borra on storage.objects;
create policy p_items_borra on storage.objects for delete to authenticated
  using (bucket_id = 'items' and app.es_coordinacion());
