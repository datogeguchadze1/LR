-- CodeCraft: private student data. Bookmarks, notes, projects, storage, search.
-- Every row belongs to auth.uid(); the admin has no policy on notes or projects.

-- Bookmarks --------------------------------------------------------------

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('lesson', 'doc', 'resource')),
  lesson_id uuid references public.lessons (id) on delete cascade,
  url text check (url is null or url ~ '^(https://|/)'),
  title text not null check (char_length(title) between 1 and 200),
  created_at timestamptz not null default now(),
  check ((target_type = 'lesson' and lesson_id is not null) or (target_type <> 'lesson' and url is not null))
);
create unique index bookmarks_lesson_unique on public.bookmarks (user_id, lesson_id) where lesson_id is not null;
create unique index bookmarks_url_unique on public.bookmarks (user_id, url) where url is not null;

-- Notes ------------------------------------------------------------------

create table public.note_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  folder_id uuid references public.note_folders (id) on delete set null,
  title text not null default '' check (char_length(title) <= 200),
  body jsonb not null default '{"type": "doc", "content": []}'::jsonb,
  body_text text not null default '' check (char_length(body_text) <= 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(body_text, '')), 'B')
  ) stored
);
create index notes_user_idx on public.notes (user_id, updated_at desc);
create index notes_lesson_idx on public.notes (user_id, lesson_id);
create index notes_search_idx on public.notes using gin (search);
create trigger notes_touch before update on public.notes for each row execute function private.touch_updated_at();

create table public.note_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  unique (user_id, name)
);

create table public.note_tag_links (
  note_id uuid not null references public.notes (id) on delete cascade,
  tag_id uuid not null references public.note_tags (id) on delete cascade,
  primary key (note_id, tag_id)
);

-- Folder, tag and note must all belong to the same user.
create function private.check_note_ownership() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'notes' then
    if new.folder_id is not null and not exists (
      select 1 from public.note_folders where id = new.folder_id and user_id = new.user_id) then
      raise exception 'folder does not belong to the note owner' using errcode = '42501';
    end if;
  elsif tg_table_name = 'note_tag_links' then
    if not exists (
      select 1 from public.notes n join public.note_tags t on t.user_id = n.user_id
      where n.id = new.note_id and t.id = new.tag_id) then
      raise exception 'tag does not belong to the note owner' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger notes_ownership before insert or update on public.notes
  for each row execute function private.check_note_ownership();
create trigger note_tag_links_ownership before insert or update on public.note_tag_links
  for each row execute function private.check_note_ownership();

-- Projects ---------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind text not null check (kind in ('browser', 'node')),
  learning_project_id uuid references public.learning_projects (id) on delete set null,
  total_bytes bigint not null default 0 check (total_bytes between 0 and 52428800),
  file_count int not null default 0 check (file_count between 0 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);
create index projects_user_idx on public.projects (user_id, updated_at desc);
create trigger projects_touch before update on public.projects for each row execute function private.touch_updated_at();

create table public.project_files (
  project_id uuid not null references public.projects (id) on delete cascade,
  path text not null check (
    char_length(path) between 1 and 400
    and path !~ '(^/|\\|(^|/)\.\.(/|$)|//|^\.$|[\x00-\x1f])'
  ),
  size_bytes int not null check (size_bytes between 0 and 52428800),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  updated_at timestamptz not null default now(),
  primary key (project_id, path)
);

-- Limits: 20 projects per student.
create function private.enforce_project_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('projects:' || new.user_id::text));
  if (select count(*) from public.projects where user_id = new.user_id) >= 20 then
    raise exception 'project limit reached (20)' using errcode = '54000';
  end if;
  return new;
end;
$$;
create trigger projects_limit before insert on public.projects
  for each row execute function private.enforce_project_limit();

-- Keep total size and file count current; the check constraint on projects
-- rejects anything over 50 MB or 1,000 files.
create function private.sync_project_totals() returns trigger
language plpgsql security definer set search_path = '' as $$
declare pid uuid := coalesce(new.project_id, old.project_id);
begin
  update public.projects p set
    total_bytes = coalesce((select sum(size_bytes) from public.project_files where project_id = pid), 0),
    file_count = (select count(*) from public.project_files where project_id = pid),
    updated_at = now()
  where p.id = pid;
  return null;
end;
$$;
create trigger project_files_totals after insert or update or delete on public.project_files
  for each row execute function private.sync_project_totals();

-- Privileges and RLS -----------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['bookmarks', 'note_folders', 'notes', 'note_tags', 'note_tag_links', 'projects', 'project_files'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant select, insert, delete on public.bookmarks to authenticated;
grant select, insert, update (name), delete on public.note_folders to authenticated;
grant select, insert, update (lesson_id, folder_id, title, body, body_text), delete on public.notes to authenticated;
grant select, insert, update (name), delete on public.note_tags to authenticated;
grant select, insert, delete on public.note_tag_links to authenticated;
grant select, insert, update (name), delete on public.projects to authenticated;
-- project_files are written by the server after limit and path checks.
grant select on public.project_files to authenticated;

do $$
declare t text;
begin
  foreach t in array array['bookmarks', 'note_folders', 'notes', 'note_tags', 'projects'] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select public.is_active_user()))',
      t || '_owner', t);
  end loop;
end $$;

create policy note_tag_links_owner on public.note_tag_links for all to authenticated
  using (exists (select 1 from public.notes n where n.id = note_id and n.user_id = (select auth.uid())))
  with check (exists (select 1 from public.notes n where n.id = note_id and n.user_id = (select auth.uid())));

create policy project_files_owner_read on public.project_files for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid())));

-- Storage ----------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-files', 'project-files', false, 52428800, null),
  ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Project files: owners may read objects under their own prefix. Uploads use
-- signed upload URLs issued by the server after limit checks, so there is no
-- insert/update policy for students.
create policy project_files_read_own on storage.objects for select to authenticated
  using (bucket_id = 'project-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Upserts need to see the existing object.
create policy avatars_select_own on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Search -----------------------------------------------------------------

-- Builds a prefix query from free text: "event loo" -> 'event':* & 'loo':*
create function private.prefix_tsquery(cfg regconfig, q text) returns tsquery
language sql immutable as $$
  select case when count(*) = 0 then null else to_tsquery(cfg, string_agg(quote_literal(w) || ':*', ' & ')) end
  from regexp_split_to_table(lower(left(coalesce(q, ''), 200)), '[^[:alnum:]_$]+') w
  where w <> '';
$$;
grant execute on function private.prefix_tsquery(regconfig, text) to authenticated;

-- Runs with the caller's rights, so RLS limits notes and projects to the owner
-- and lessons to published content.
create function public.search_all(
  p_query text,
  p_locale public.locale default 'en',
  p_kinds text[] default array['lesson', 'exercise', 'note', 'project'],
  p_direction uuid default null,
  p_difficulty public.difficulty default null,
  p_limit int default 30
)
returns table (kind text, id uuid, title text, snippet text, url text, direction_id uuid, difficulty public.difficulty, rank real)
language plpgsql stable security invoker set search_path = '' as $$
declare
  cfg regconfig := case when p_locale = 'en' then 'english'::regconfig else 'simple'::regconfig end;
  tq tsquery := private.prefix_tsquery(cfg, p_query);
  sq tsquery := private.prefix_tsquery('simple'::regconfig, p_query);
  lim int := least(greatest(coalesce(p_limit, 30), 1), 50);
begin
  if tq is null then
    return;
  end if;
  return query
  select * from (
    select 'lesson'::text, l.id, lt.title,
      ts_headline(cfg, left(lt.summary || ' ' || lt.body_text, 4000), tq, 'MaxFragments=1,MaxWords=24,MinWords=8,StartSel=<<,StopSel=>>'),
      '/learn/' || d.slug || '/' || l.slug, d.id, l.difficulty, ts_rank(lt.search, tq)
    from public.lesson_translations lt
    join public.lessons l on l.id = lt.lesson_id
    join public.topics t on t.id = l.topic_id
    join public.modules m on m.id = t.module_id
    join public.directions d on d.id = m.direction_id
    where 'lesson' = any (p_kinds) and lt.locale = p_locale and lt.search @@ tq
      and (p_direction is null or d.id = p_direction)
      and (p_difficulty is null or l.difficulty = p_difficulty)
    union all
    select 'exercise', e.id, et.title, left(et.objective, 200),
      '/learn/' || d.slug || '/' || l.slug || '#exercise-' || e.slug, d.id, e.difficulty,
      ts_rank(to_tsvector('simple'::regconfig, et.title || ' ' || et.objective), sq)
    from public.exercise_translations et
    join public.exercises e on e.id = et.exercise_id
    join public.lessons l on l.id = e.lesson_id
    join public.topics t on t.id = l.topic_id
    join public.modules m on m.id = t.module_id
    join public.directions d on d.id = m.direction_id
    where 'exercise' = any (p_kinds) and et.locale = p_locale
      and to_tsvector('simple'::regconfig, et.title || ' ' || et.objective) @@ sq
      and (p_direction is null or d.id = p_direction)
      and (p_difficulty is null or e.difficulty = p_difficulty)
    union all
    select 'note', n.id, coalesce(nullif(n.title, ''), 'Untitled note'),
      ts_headline('simple'::regconfig, left(n.body_text, 4000), sq, 'MaxFragments=1,MaxWords=24,MinWords=8,StartSel=<<,StopSel=>>'),
      '/notes/' || n.id, null::uuid, null::public.difficulty, ts_rank(n.search, sq)
    from public.notes n
    where 'note' = any (p_kinds) and n.user_id = auth.uid() and n.search @@ sq
    union all
    select 'project', p.id, p.name, p.kind, '/projects/' || p.id, null::uuid, null::public.difficulty,
      ts_rank(to_tsvector('simple'::regconfig, p.name), sq)
    from public.projects p
    where 'project' = any (p_kinds) and p.user_id = auth.uid()
      and to_tsvector('simple'::regconfig, p.name) @@ sq
  ) r
  order by 8 desc
  limit lim;
end;
$$;

revoke all on function public.search_all(text, public.locale, text[], uuid, public.difficulty, int) from public, anon;
grant execute on function public.search_all(text, public.locale, text[], uuid, public.difficulty, int) to authenticated;
