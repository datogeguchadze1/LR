-- CodeCraft: identity, roles, settings, configuration.
-- Privileges are granted explicitly per table; RLS is enabled on every table.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create type public.app_role as enum ('admin', 'student');
create type public.account_status as enum ('active', 'suspended');
create type public.locale as enum ('en', 'ka');
create type public.theme_preference as enum ('system', 'light', 'dark');

-- Shared trigger: keep updated_at current.
create function private.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Profiles ---------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null check (char_length(display_name) between 1 and 80),
  avatar_path text check (avatar_path is null or char_length(avatar_path) <= 300),
  role public.app_role not null default 'student',
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- At most one admin, enforced by the database.
create unique index profiles_one_admin on public.profiles (role) where role = 'admin';
create index profiles_display_name_idx on public.profiles (lower(display_name));

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

alter table public.profiles enable row level security;

create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  locale public.locale not null default 'en',
  theme public.theme_preference not null default 'system',
  learning_prefs jsonb not null default '{}'::jsonb check (jsonb_typeof(learning_prefs) = 'object'),
  updated_at timestamptz not null default now()
);

create trigger user_settings_touch before update on public.user_settings
  for each row execute function private.touch_updated_at();

alter table public.user_settings enable row level security;

create table public.app_config (
  key text primary key,
  value jsonb not null,
  student_visible boolean not null default false,
  updated_at timestamptz not null default now()
);

create trigger app_config_touch before update on public.app_config
  for each row execute function private.touch_updated_at();

alter table public.app_config enable row level security;

-- Helpers ----------------------------------------------------------------

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and status = 'active'
  );
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_active_user() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_active_user() to authenticated;

-- New auth users get a student profile and default settings.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  name text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(new.email, '@', 1)
  );
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, left(name, 80));
  insert into public.user_settings (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Keep profiles.email in sync when the auth email changes.
create function private.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function private.handle_user_email_change();

-- One-time admin bootstrap. Only the service role can call it; it refuses to run
-- once an admin exists or the bootstrap flag is set.
create function public.bootstrap_admin(target uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.app_config where key = 'admin_bootstrapped') then
    return 'already_bootstrapped';
  end if;
  if exists (select 1 from public.profiles where role = 'admin') then
    insert into public.app_config (key, value) values ('admin_bootstrapped', 'true'::jsonb);
    return 'admin_exists';
  end if;
  update public.profiles set role = 'admin' where id = target;
  if not found then
    raise exception 'profile % not found', target;
  end if;
  insert into public.app_config (key, value) values ('admin_bootstrapped', 'true'::jsonb);
  return 'created';
end;
$$;

revoke all on function public.bootstrap_admin(uuid) from public, anon, authenticated;
grant execute on function public.bootstrap_admin(uuid) to service_role;

-- Privileges -------------------------------------------------------------

revoke all on public.profiles, public.user_settings, public.app_config from anon, authenticated;

-- Students may only change their own display name and avatar. role and status
-- have no UPDATE grant at all, so no client request can change them.
grant select on public.profiles to authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated;

grant select, update (locale, theme, learning_prefs) on public.user_settings to authenticated;

grant select on public.app_config to authenticated;
grant insert, update, delete on public.app_config to authenticated; -- narrowed by RLS to the admin

-- Policies ---------------------------------------------------------------

create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy settings_select_own on public.user_settings for select to authenticated
  using (user_id = (select auth.uid()));

create policy settings_update_own on public.user_settings for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy app_config_select on public.app_config for select to authenticated
  using (student_visible or (select public.is_admin()));

create policy app_config_admin_insert on public.app_config for insert to authenticated
  with check ((select public.is_admin()) and key <> 'admin_bootstrapped');

create policy app_config_admin_update on public.app_config for update to authenticated
  using ((select public.is_admin()) and key <> 'admin_bootstrapped')
  with check ((select public.is_admin()) and key <> 'admin_bootstrapped');

create policy app_config_admin_delete on public.app_config for delete to authenticated
  using ((select public.is_admin()) and key <> 'admin_bootstrapped');
