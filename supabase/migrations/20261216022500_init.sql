-- Panorama (iOS) — Migración inicial Supabase (Postgres + RLS + Storage)
-- Reglas cubiertas: R2 (visibilidad), R3 (propiedad exclusiva), R6 (fechas), R7 (capacidad), R9 (unicidad RSVP), R20 (storage por usuario)

create extension if not exists "pgcrypto";

-- 1. Función de actualización automática de updated_at
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 2. Tabla de perfiles de usuario (public.profiles)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 50),
  avatar_url text,
  preferred_categories text[] not null default '{}',
  default_reminder_minutes integer not null default 30 check (default_reminder_minutes between 0 and 10080),
  theme_preference text not null default 'system' check (theme_preference in ('system', 'light', 'dark')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists on_profiles_updated on public.profiles;
create trigger on_profiles_updated
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Trigger automático al registrar usuario en auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  initial_name text;
begin
  initial_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Usuario Panorama'
  );

  if char_length(initial_name) < 2 then
    initial_name := 'Usuario Panorama';
  elsif char_length(initial_name) > 50 then
    initial_name := left(initial_name, 50);
  end if;

  insert into public.profiles (id, email, display_name)
  values (new.id, coalesce(new.email, ''), initial_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Tabla de eventos (public.events)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 80),
  description text not null default '' check (char_length(description) <= 500),
  category text not null check (category in ('tech', 'music', 'sports', 'community', 'study', 'other')),
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled', 'completed')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location_name text,
  address text,
  latitude double precision check (latitude is null or (latitude between -90 and 90)),
  longitude double precision check (longitude is null or (longitude between -180 and 180)),
  cover_image_url text,
  capacity integer check (capacity is null or (capacity >= 1 and capacity <= 5000)),
  is_public boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint events_ends_after_starts check (ends_at > starts_at)
);

create index if not exists idx_events_starts_at on public.events (starts_at);
create index if not exists idx_events_category on public.events (category);
create index if not exists idx_events_organizer_id on public.events (organizer_id);
create index if not exists idx_events_public_status_starts on public.events (is_public, status, starts_at);

drop trigger if exists on_events_updated on public.events;
create trigger on_events_updated
  before update on public.events
  for each row execute function public.handle_updated_at();

-- 4. Tabla de asistencias RSVP (public.event_attendances)
create table if not exists public.event_attendances (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('going', 'interested', 'not_going')),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint event_attendances_unique_user_event unique (event_id, user_id)
);

create index if not exists idx_event_attendances_event_id on public.event_attendances (event_id);
create index if not exists idx_event_attendances_user_id on public.event_attendances (user_id);

drop trigger if exists on_event_attendances_updated on public.event_attendances;
create trigger on_event_attendances_updated
  before update on public.event_attendances
  for each row execute function public.handle_updated_at();

-- 5. Permisos explícitos para Data API (rol authenticated)
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update, delete on public.event_attendances to authenticated;

-- 6. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_attendances enable row level security;

-- Políticas para profiles (acceso estricto al propio perfil)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Políticas para events (R2 y R3)
drop policy if exists "events_select_public_or_owner" on public.events;
create policy "events_select_public_or_owner"
  on public.events
  for select
  to authenticated
  using (is_public = true or organizer_id = (select auth.uid()));

drop policy if exists "events_insert_owner" on public.events;
create policy "events_insert_owner"
  on public.events
  for insert
  to authenticated
  with check (organizer_id = (select auth.uid()));

drop policy if exists "events_update_owner" on public.events;
create policy "events_update_owner"
  on public.events
  for update
  to authenticated
  using (organizer_id = (select auth.uid()))
  with check (organizer_id = (select auth.uid()));

drop policy if exists "events_delete_owner" on public.events;
create policy "events_delete_owner"
  on public.events
  for delete
  to authenticated
  using (organizer_id = (select auth.uid()));

-- Políticas para event_attendances (R9)
drop policy if exists "attendances_select_visible_events" on public.event_attendances;
create policy "attendances_select_visible_events"
  on public.event_attendances
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.events e
      where e.id = event_attendances.event_id
        and (e.is_public = true or e.organizer_id = (select auth.uid()))
    )
  );

drop policy if exists "attendances_insert_own" on public.event_attendances;
create policy "attendances_insert_own"
  on public.event_attendances
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.events e
      where e.id = event_attendances.event_id
        and (e.is_public = true or e.organizer_id = (select auth.uid()))
    )
  );

drop policy if exists "attendances_update_own" on public.event_attendances;
create policy "attendances_update_own"
  on public.event_attendances
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "attendances_delete_own" on public.event_attendances;
create policy "attendances_delete_own"
  on public.event_attendances
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 7. Bucket Storage event-covers y políticas (R3, R20)
insert into storage.buckets (id, name, public)
values ('event-covers', 'event-covers', true)
on conflict (id) do nothing;

drop policy if exists "event_covers_public_read" on storage.objects;
create policy "event_covers_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'event-covers');

drop policy if exists "event_covers_owner_insert" on storage.objects;
create policy "event_covers_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'event-covers'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "event_covers_owner_update" on storage.objects;
create policy "event_covers_owner_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'event-covers'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'event-covers'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "event_covers_owner_delete" on storage.objects;
create policy "event_covers_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'event-covers'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );
