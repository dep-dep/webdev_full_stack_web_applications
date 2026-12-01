/*
 * File: supabase/schema.sql
 * Author: Isaac
 * Date: 2026-12-01
 * Description: Creates the database for the IMR movie portal: a "profiles" table that
 * gives every user a role (admin or viewer) and a "movies" table that stores each
 * movie's or TV show's title, list of actors, release year and type (movie or tv_show).
 * Inputs: run once in the Supabase dashboard (SQL Editor > New query > paste > Run).
 * It is safe to run again; every statement checks whether the object already exists.
 * Processing: tables are created with CHECK constraints, a trigger cleans and validates
 * every movie before it is saved, another trigger creates a viewer profile for each new
 * sign-up, and Row Level Security (RLS) policies decide who may read or change data.
 * Output: any signed-in user can read movies, only admins can add, edit or delete them,
 * and nobody can change their own role from the app (roles are set in the dashboard).
 * Modified by Harderick (2026-12-01): added the media_type column (movie or tv_show) so the catalogue
 * can hold TV shows (existing rows default to movie), and the
 * movies_unique_title_year_type index so the same title (ignoring capitals), year and
 * type can never be added twice, even if the app's own duplicate check is bypassed.
 */

-- ===========================================================================
-- 1. PROFILES: one row per user, holding their role
-- ===========================================================================

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text,
  role       text not null default 'viewer'
             constraint profiles_role_valid check (role in ('admin', 'viewer')),
  created_at timestamptz not null default now()
);

-- Create a "viewer" profile automatically whenever someone signs up.
-- SECURITY DEFINER lets the function write to public.profiles even though the
-- new user has no permission to insert there themselves.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Give a profile to anyone who signed up before this script was run.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- ===========================================================================
-- 2. ROLE HELPER: is the current user an admin?
-- ===========================================================================

-- Used by the movie policies below. SECURITY DEFINER lets it read profiles
-- without being blocked by the profiles RLS policy.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

-- ===========================================================================
-- 3. MOVIES: the catalogue
-- ===========================================================================

create table if not exists public.movies (
  id           uuid primary key default gen_random_uuid(),
  title        text not null
               constraint movies_title_length check (char_length(title) between 1 and 200),
  actors       text[] not null
               constraint movies_actors_count check (cardinality(actors) between 1 and 50),
  release_year integer not null
               constraint movies_release_year_min check (release_year >= 1888),
  created_at   timestamptz not null default now(),
  created_by   uuid references auth.users (id) on delete set null
);

-- The catalogue holds TV shows as well as movies. Added with "if not exists" so that
-- running this file again on an existing database adds the column; every existing
-- row becomes a movie. For TV shows, release_year is the year the show first aired.
alter table public.movies
  add column if not exists media_type text not null default 'movie'
  constraint movies_media_type_valid check (media_type in ('movie', 'tv_show'));

-- No duplicates: the same title (ignoring capital letters), year and type can only be
-- in the catalogue once. A movie and a TV show may still share a name (e.g. Fargo).
-- The app checks this too, but this index makes it impossible even if the app is
-- bypassed or two admins save at the same moment. If this line fails, the table
-- already has duplicates; find them with:
--   select lower(title), release_year, media_type, count(*) from public.movies
--   group by 1, 2, 3 having count(*) > 1;
create unique index if not exists movies_unique_title_year_type
  on public.movies (lower(title), release_year, media_type);

-- Clean and validate every movie before it is inserted or updated.
-- This runs before the CHECK constraints, so they see the cleaned values.
--   * title:        surrounding spaces removed
--   * actors:       each name trimmed, blanks dropped, duplicates removed
--                   (case-insensitive, first spelling kept, original order kept)
--   * release_year: no later than five years from now (CHECK cannot use now())
--   * created_by:   set to the signed-in user on insert, never changed on update
create or replace function public.clean_and_validate_movie()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  latest_allowed_year integer := extract(year from now())::integer + 5;
begin
  -- Title
  new.title := btrim(new.title);

  -- Actors
  new.actors := array(
    select unique_actor.name
    from (
      select distinct on (lower(btrim(actor.name)))
             btrim(actor.name) as name,
             actor.list_order
      from unnest(new.actors) with ordinality as actor (name, list_order)
      where btrim(coalesce(actor.name, '')) <> ''
      order by lower(btrim(actor.name)), actor.list_order
    ) as unique_actor
    order by unique_actor.list_order
  );

  if cardinality(new.actors) = 0 then
    raise exception 'A movie needs at least one actor.'
      using errcode = 'check_violation';
  end if;

  if exists (select 1 from unnest(new.actors) as actor_name where char_length(actor_name) > 100) then
    raise exception 'Each actor name must be 100 characters or fewer.'
      using errcode = 'check_violation';
  end if;

  -- Release year (upper bound)
  if new.release_year > latest_allowed_year then
    raise exception 'Release year cannot be later than %.', latest_allowed_year
      using errcode = 'check_violation';
  end if;

  -- Who added the movie
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  else
    new.created_by := old.created_by;
  end if;

  return new;
end;
$$;

drop trigger if exists movies_clean_and_validate on public.movies;
create trigger movies_clean_and_validate
  before insert or update on public.movies
  for each row execute function public.clean_and_validate_movie();

-- ===========================================================================
-- 4. ROW LEVEL SECURITY: who can do what
-- ===========================================================================

alter table public.profiles enable row level security;
alter table public.movies   enable row level security;

-- Profiles: a user can read only their own profile (the navbar shows their role).
-- There are deliberately NO insert/update/delete policies, so nobody can make
-- themselves an admin from the app. Roles are changed in the dashboard only.
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Movies: every signed-in user can read the catalogue.
drop policy if exists "Signed-in users can read movies" on public.movies;
create policy "Signed-in users can read movies"
  on public.movies for select
  to authenticated
  using (true);

-- Movies: only admins can add, edit or delete.
drop policy if exists "Admins can add movies" on public.movies;
create policy "Admins can add movies"
  on public.movies for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins can edit movies" on public.movies;
create policy "Admins can edit movies"
  on public.movies for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete movies" on public.movies;
create policy "Admins can delete movies"
  on public.movies for delete
  to authenticated
  using ((select public.is_admin()));

-- ===========================================================================
-- 5. TABLE PERMISSIONS for the Supabase API roles
-- ===========================================================================

-- Logged-out visitors ("anon") get nothing. Signed-in users get table access,
-- which the RLS policies above then narrow down.
revoke all on public.profiles, public.movies from anon;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.movies to authenticated;
grant execute on function public.is_admin() to authenticated;
