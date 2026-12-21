-- Autenticación y permisos por rol — banco Saber 11
begin;

-- 1) Perfil con institución al registrarse -------------------------------------
create or replace function app.nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  insert into public.usuarios (uid, correo, nombre, rol, institucion_id)
  values (new.id::text,
          new.email,
          coalesce(new.raw_user_meta_data ->> 'nombre', split_part(new.email, '@', 1)),
          coalesce(new.raw_user_meta_data ->> 'rol', 'docente'),
          (select id from public.instituciones order by creado limit 1))
  on conflict (uid) do update
     set correo = excluded.correo,
         nombre = coalesce(public.usuarios.nombre, excluded.nombre);
  return new;
end;
$function$;

-- 2) Funciones de apoyo para las políticas -------------------------------------
create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = public as $fn$
  select rol from public.usuarios where uid = auth.uid()::text and activo;
$fn$;

create or replace function public.mi_institucion() returns uuid
language sql stable security definer set search_path = public as $fn$
  select institucion_id from public.usuarios where uid = auth.uid()::text and activo;
$fn$;

create or replace function public.es_staff() returns boolean
language sql stable security definer set search_path = public as $fn$
  select coalesce(public.mi_rol() in ('docente', 'coordinador', 'admin'), false);
$fn$;

create or replace function public.es_coordinacion() returns boolean
language sql stable security definer set search_path = public as $fn$
  select coalesce(public.mi_rol() in ('coordinador', 'admin'), false);
$fn$;

grant execute on function public.mi_rol(), public.mi_institucion(), public.es_staff(), public.es_coordinacion() to authenticated;

-- 3) Políticas por rol ---------------------------------------------------------
-- situaciones
drop policy if exists p_situaciones_lectura on public.situaciones;
create policy p_situaciones_lectura on public.situaciones
  for select to authenticated using (true);

drop policy if exists p_situaciones_autor_escribe on public.situaciones;
create policy p_situaciones_autor_escribe on public.situaciones
  for insert to authenticated with check (public.es_staff() and autor_uid = auth.uid()::text);

drop policy if exists p_situaciones_autor_actualiza on public.situaciones;
create policy p_situaciones_autor_actualiza on public.situaciones
  for update to authenticated
  using (public.es_coordinacion() or autor_uid = auth.uid()::text)
  with check (public.es_staff());

drop policy if exists p_situaciones_autor_borra on public.situaciones;
create policy p_situaciones_autor_borra on public.situaciones
  for delete to authenticated
  using (public.es_coordinacion() or autor_uid = auth.uid()::text);

-- preguntas
drop policy if exists p_preguntas_lectura on public.preguntas;
create policy p_preguntas_lectura on public.preguntas
  for select to authenticated using (true);

drop policy if exists p_preguntas_escritura on public.preguntas;
create policy p_preguntas_escritura on public.preguntas
  for all to authenticated
  using (public.es_staff())
  with check (public.es_staff());

-- claves (solo docentes y coordinación)
drop policy if exists p_claves_staff on public.claves_pregunta;
create policy p_claves_staff on public.claves_pregunta
  for all to authenticated
  using (public.es_staff())
  with check (public.es_staff());

-- instituciones
drop policy if exists p_instituciones_lectura on public.instituciones;
create policy p_instituciones_lectura on public.instituciones
  for select to authenticated using (true);

-- usuarios: cada quien ve su perfil; coordinación ve y administra todos
drop policy if exists p_usuarios_propio on public.usuarios;
create policy p_usuarios_propio on public.usuarios
  for select to authenticated using (uid = auth.uid()::text or public.es_coordinacion());

drop policy if exists p_usuarios_admin on public.usuarios;
create policy p_usuarios_admin on public.usuarios
  for all to authenticated
  using (public.es_coordinacion())
  with check (public.es_coordinacion());

commit;
