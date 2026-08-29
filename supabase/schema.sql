-- ============================================================
--  ESQUEMA SUPABASE - App "Pádel Amigos" (v2 - Secure by Design)
--  Ejecuta TODO este script en el SQL Editor de tu proyecto
--  Supabase (Dashboard > SQL Editor > New query).
--
--  IMPORTANTE: este script REEMPLAZA el acceso abierto (anon)
--  anterior. A partir de ahora solo los usuarios autenticados
--  pueden leer/escribir. Quien no esté logueado no verá nada.
-- ============================================================

-- ------------------------------------------------------------
-- Tabla: jugadores (perfil de cada amigo, vinculado al login)
-- El auth_user_id es el UID que genera Supabase Auth al
-- registrarse. El apodo es visible para todos.
-- ------------------------------------------------------------
create table if not exists public.jugadores (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  apodo text not null,
  creado_en timestamptz not null default now()
);

-- Migración desde el esquema v1 (que usaba "nombre" en vez de "apodo"/"auth_user_id").
-- Las sentencias son idempotentes: si la tabla ya era v2, no hacen nada.
alter table public.jugadores drop column if exists nombre;
alter table public.jugadores add column if not exists apodo text; -- sin not null para migrar
alter table public.jugadores add column if not exists auth_user_id uuid unique references auth.users(id) on delete cascade;

-- ------------------------------------------------------------
-- Tabla: parejas (los dos miembros de cada pareja en un partido)
-- ------------------------------------------------------------
create table if not exists public.parejas (
  id uuid primary key default gen_random_uuid(),
  jugador_a uuid references public.jugadores(id) on delete cascade,
  jugador_b uuid references public.jugadores(id) on delete cascade
);

-- ------------------------------------------------------------
-- Tabla: partidos (histórico de enfrentamientos del grupo)
-- ------------------------------------------------------------
create table if not exists public.partidos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  pareja1 uuid references public.parejas(id) on delete cascade,
  pareja2 uuid references public.parejas(id) on delete cascade,
  sets_pareja1 int not null default 0 check (sets_pareja1 >= 0),
  sets_pareja2 int not null default 0 check (sets_pareja2 >= 0),
  ganador text not null check (ganador in ('pareja1', 'pareja2')),
  creado_en timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Tabla: equipos (formaciones guardadas para partidos futuros)
-- ------------------------------------------------------------
create table if not exists public.equipos (
  id uuid primary key default gen_random_uuid(),
  partido_id uuid references public.partidos(id) on delete cascade,
  jugador_1 uuid references public.jugadores(id) on delete cascade,
  jugador_2 uuid references public.jugadores(id) on delete cascade,
  nombre text
);

-- ------------------------------------------------------------
-- Tabla: citas (partidos programados / fechas)
-- ------------------------------------------------------------
create table if not exists public.citas (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  hora time,
  descripcion text,
  partido_plan uuid references public.partidos(id) on delete cascade,
  equipo_1 uuid references public.equipos(id) on delete cascade,
  equipo_2 uuid references public.equipos(id) on delete cascade,
  creado_en timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Índices de rendimiento
-- ------------------------------------------------------------
create index if not exists idx_jugadores_apodo on public.jugadores (apodo);
create index if not exists idx_partidos_fecha on public.partidos (fecha);
create index if not exists idx_parejas_jugador_a on public.parejas (jugador_a);
create index if not exists idx_parejas_jugador_b on public.parejas (jugador_b);

-- ------------------------------------------------------------
-- ROW LEVEL SECURITY
-- Los datos son del grupo: cualquier usuario AUTENTICADO puede
-- leer y escribir. Los ANÓNIMOS no pueden hacer nada.
--
-- La tabla "jugadores" sigue una regla especial:
--   - Leer: cualquier autenticado (para ver los jugadores del grupo).
--   - Escribir(SELECT sobre auth_user_id): cada uno solo su fila.
--     Insert/update de un apodo: cualquier autenticado puede
--     insertar su propio perfil; el email/apodo se vincula a su uid.
-- ------------------------------------------------------------
alter table public.jugadores enable row level security;
alter table public.parejas   enable row level security;
alter table public.partidos  enable row level security;
alter table public.equipos   enable row level security;
alter table public.citas     enable row level security;

-- Jugadores: lectura para autenticados
create policy "leer jugadores autenticados" on public.jugadores
  for select to authenticated using (true);

-- Jugadores: cada usuario puede insertar su propio perfil
create policy "insertar propio perfil" on public.jugadores
  for insert to authenticated with check (auth.uid() = auth_user_id);

-- Jugadores: cada usuario solo puede actualizar su propio apodo/email
create policy "update propio perfil" on public.jugadores
  for update to authenticated using (auth.uid() = auth_user_id) with check (auth.uid() = auth_user_id);

-- Jugadores: el borrado lo gestiona la función del servidor (propietario)
create policy "borrar propio perfil" on public.jugadores
  for delete to authenticated using (auth.uid() = auth_user_id);

-- Parejas: lectura y escritura para autenticados del grupo
create policy "leer parejas" on public.parejas for select to authenticated using (true);
create policy "escribir parejas" on public.parejas for insert to authenticated with check (true);
create policy "borrar parejas" on public.parejas for delete to authenticated using (true);

-- Partidos: lectura y escritura para autenticados del grupo
create policy "leer partidos" on public.partidos for select to authenticated using (true);
create policy "escribir partidos" on public.partidos for insert to authenticated with check (true);
create policy "borrar partidos" on public.partidos for delete to authenticated using (true);

-- Equipos: lectura y escritura para autenticados del grupo
create policy "leer equipos" on public.equipos for select to authenticated using (true);
create policy "escribir equipos" on public.equipos for insert to authenticated with check (true);
create policy "borrar equipos" on public.equipos for delete to authenticated using (true);

-- Citas: lectura y escritura para autenticados del grupo
create policy "leer citas" on public.citas for select to authenticated using (true);
create policy "escribir citas" on public.citas for insert to authenticated with check (true);
create policy "borrar citas" on public.citas for delete to authenticated using (true);

-- ------------------------------------------------------------
-- El acceso a los datos se hace DIRECTO a la base (PostgREST) con el
-- usuario autenticado y las políticas RLS de arriba. No se necesitan
-- Edge Functions: el frontend (src/lib/api.js) lee/escribe con el
-- token del usuario y estas policies permiten a los autenticados
-- leer/escribir los datos compartidos del grupo.
-- ------------------------------------------------------------
