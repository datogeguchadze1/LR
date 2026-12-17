-- CodeCraft: curriculum hierarchy (Direction > Module > Topic > Lesson),
-- independent per-locale content, references, drafts and version history.

create type public.track_kind as enum ('core', 'specialization');
create type public.content_status as enum ('draft', 'published', 'archived');
create type public.difficulty as enum ('beginner', 'intermediate', 'advanced', 'expert');

create domain public.slug as text
  check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(value) <= 80);

-- Directions -------------------------------------------------------------

create table public.directions (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  kind public.track_kind not null,
  position int not null default 0,
  icon text not null default 'book-open' check (icon ~ '^[a-z0-9-]{1,40}$'),
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.direction_translations (
  direction_id uuid not null references public.directions (id) on delete cascade,
  locale public.locale not null,
  title text not null check (char_length(title) between 1 and 120),
  summary text not null default '' check (char_length(summary) <= 600),
  primary key (direction_id, locale)
);

create table public.direction_prerequisites (
  direction_id uuid not null references public.directions (id) on delete cascade,
  prerequisite_id uuid not null references public.directions (id) on delete cascade,
  primary key (direction_id, prerequisite_id),
  check (direction_id <> prerequisite_id)
);

-- Modules ----------------------------------------------------------------

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  direction_id uuid not null references public.directions (id) on delete cascade,
  slug public.slug not null,
  position int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (direction_id, slug)
);
create index modules_direction_idx on public.modules (direction_id, position);

create table public.module_translations (
  module_id uuid not null references public.modules (id) on delete cascade,
  locale public.locale not null,
  title text not null check (char_length(title) between 1 and 120),
  summary text not null default '' check (char_length(summary) <= 600),
  primary key (module_id, locale)
);

-- Topics -----------------------------------------------------------------

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  slug public.slug not null,
  position int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, slug)
);
create index topics_module_idx on public.topics (module_id, position);

create table public.topic_translations (
  topic_id uuid not null references public.topics (id) on delete cascade,
  locale public.locale not null,
  title text not null check (char_length(title) between 1 and 120),
  summary text not null default '' check (char_length(summary) <= 600),
  primary key (topic_id, locale)
);

-- Lessons ----------------------------------------------------------------

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  slug public.slug not null,
  position int not null default 0,
  difficulty public.difficulty not null default 'beginner',
  estimated_minutes int not null default 10 check (estimated_minutes between 1 and 600),
  -- e.g. {"read": true, "knowledgeCheck": true, "exercises": "all" | ["<exercise slug>"]}
  completion_rule jsonb not null default '{"read": true}'::jsonb
    check (jsonb_typeof(completion_rule) = 'object'),
  status public.content_status not null default 'draft',
  content_version int not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (topic_id, slug)
);
create index lessons_topic_idx on public.lessons (topic_id, position);
create unique index lessons_slug_global on public.lessons (slug);

create table public.lesson_translations (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  locale public.locale not null,
  title text not null check (char_length(title) between 1 and 160),
  summary text not null default '' check (char_length(summary) <= 800),
  objectives text[] not null default '{}',
  body jsonb not null default '{"blocks": []}'::jsonb check (jsonb_typeof(body) = 'object'),
  body_text text not null default '',
  -- {"ecmascript": "ES2022", "node": ">=18", "browsers": "...", "deprecated": [...], "notes": "..."}
  version_info jsonb not null default '{}'::jsonb check (jsonb_typeof(version_info) = 'object'),
  status public.content_status not null default 'draft',
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    case locale
      when 'en' then
        setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(summary, '')), 'B') ||
        setweight(to_tsvector('english'::regconfig, coalesce(body_text, '')), 'C')
      else
        setweight(to_tsvector('simple'::regconfig, coalesce(title, '')), 'A') ||
        setweight(to_tsvector('simple'::regconfig, coalesce(summary, '')), 'B') ||
        setweight(to_tsvector('simple'::regconfig, coalesce(body_text, '')), 'C')
    end
  ) stored,
  primary key (lesson_id, locale)
);
create index lesson_translations_search_idx on public.lesson_translations using gin (search);

create table public.lesson_prerequisites (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  prerequisite_id uuid not null references public.lessons (id) on delete cascade,
  primary key (lesson_id, prerequisite_id),
  check (lesson_id <> prerequisite_id)
);

create table public.lesson_related (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  related_id uuid not null references public.lessons (id) on delete cascade,
  primary key (lesson_id, related_id),
  check (lesson_id <> related_id)
);

create table public.lesson_references (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  url text not null check (url ~ '^https://'),
  source text not null check (char_length(source) between 1 and 60),
  position int not null default 0
);
create index lesson_references_lesson_idx on public.lesson_references (lesson_id, position);

-- Drafts and version history --------------------------------------------

create table public.content_drafts (
  entity_type text not null check (entity_type in ('direction', 'module', 'topic', 'lesson', 'exercise', 'question')),
  entity_id uuid not null,
  locale public.locale not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (entity_type, entity_id, locale)
);

create table public.content_versions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  locale public.locale not null,
  version int not null,
  snapshot jsonb not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (entity_type, entity_id, locale, version)
);
create index content_versions_entity_idx on public.content_versions (entity_type, entity_id, locale, version desc);

-- Touch triggers ---------------------------------------------------------

create trigger directions_touch before update on public.directions for each row execute function private.touch_updated_at();
create trigger modules_touch before update on public.modules for each row execute function private.touch_updated_at();
create trigger topics_touch before update on public.topics for each row execute function private.touch_updated_at();
create trigger lessons_touch before update on public.lessons for each row execute function private.touch_updated_at();
create trigger lesson_translations_touch before update on public.lesson_translations for each row execute function private.touch_updated_at();
create trigger content_drafts_touch before update on public.content_drafts for each row execute function private.touch_updated_at();

-- Privileges and RLS -----------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array[
    'directions', 'direction_translations', 'direction_prerequisites',
    'modules', 'module_translations', 'topics', 'topic_translations',
    'lessons', 'lesson_translations', 'lesson_prerequisites', 'lesson_related',
    'lesson_references', 'content_drafts', 'content_versions'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Visibility helpers: a row is visible to students when it and all its
-- ancestors are published.
create function private.direction_visible(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.directions where id = d and status = 'published');
$$;

create function private.module_visible(m uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.modules mo join public.directions di on di.id = mo.direction_id
    where mo.id = m and mo.status = 'published' and di.status = 'published'
  );
$$;

create function private.topic_visible(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.topics tp
    join public.modules mo on mo.id = tp.module_id
    join public.directions di on di.id = mo.direction_id
    where tp.id = t and tp.status = 'published' and mo.status = 'published' and di.status = 'published'
  );
$$;

create function private.lesson_visible(l uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.lessons le
    join public.topics tp on tp.id = le.topic_id
    join public.modules mo on mo.id = tp.module_id
    join public.directions di on di.id = mo.direction_id
    where le.id = l and le.status = 'published' and tp.status = 'published'
      and mo.status = 'published' and di.status = 'published'
  );
$$;

grant usage on schema private to authenticated;
grant execute on function private.direction_visible(uuid), private.module_visible(uuid),
  private.topic_visible(uuid), private.lesson_visible(uuid) to authenticated;

-- Admin: full access to every curriculum table.
do $$
declare t text;
begin
  foreach t in array array[
    'directions', 'direction_translations', 'direction_prerequisites',
    'modules', 'module_translations', 'topics', 'topic_translations',
    'lessons', 'lesson_translations', 'lesson_prerequisites', 'lesson_related',
    'lesson_references', 'content_drafts', 'content_versions'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      t || '_admin_all', t);
  end loop;
end $$;

-- Students: published content only.
create policy directions_read on public.directions for select to authenticated
  using (status = 'published');
create policy direction_translations_read on public.direction_translations for select to authenticated
  using (private.direction_visible(direction_id));
create policy direction_prerequisites_read on public.direction_prerequisites for select to authenticated
  using (private.direction_visible(direction_id));

create policy modules_read on public.modules for select to authenticated
  using (private.module_visible(id));
create policy module_translations_read on public.module_translations for select to authenticated
  using (private.module_visible(module_id));

create policy topics_read on public.topics for select to authenticated
  using (private.topic_visible(id));
create policy topic_translations_read on public.topic_translations for select to authenticated
  using (private.topic_visible(topic_id));

create policy lessons_read on public.lessons for select to authenticated
  using (private.lesson_visible(id));
create policy lesson_translations_read on public.lesson_translations for select to authenticated
  using (status = 'published' and private.lesson_visible(lesson_id));
create policy lesson_prerequisites_read on public.lesson_prerequisites for select to authenticated
  using (private.lesson_visible(lesson_id) and private.lesson_visible(prerequisite_id));
create policy lesson_related_read on public.lesson_related for select to authenticated
  using (private.lesson_visible(lesson_id) and private.lesson_visible(related_id));
create policy lesson_references_read on public.lesson_references for select to authenticated
  using (private.lesson_visible(lesson_id));
-- content_drafts and content_versions: admin only (no student policy).

-- Public roadmap for the Welcome page: titles and counts only, never lesson bodies.
create function public.public_roadmap(p_locale public.locale default 'en')
returns table (
  id uuid, slug text, kind public.track_kind, sort_order int, icon text,
  title text, summary text, module_count int, lesson_count int
)
language sql stable security definer set search_path = '' as $$
  select d.id, d.slug::text, d.kind, d.position, d.icon,
    coalesce(tl.title, te.title), coalesce(tl.summary, te.summary),
    (select count(*)::int from public.modules m where m.direction_id = d.id and m.status = 'published'),
    (select count(*)::int from public.lessons l
       join public.topics t on t.id = l.topic_id
       join public.modules m on m.id = t.module_id
      where m.direction_id = d.id and l.status = 'published' and t.status = 'published' and m.status = 'published')
  from public.directions d
  left join public.direction_translations tl on tl.direction_id = d.id and tl.locale = p_locale
  left join public.direction_translations te on te.direction_id = d.id and te.locale = 'en'
  where d.status = 'published'
  order by d.kind, d.position;
$$;

revoke all on function public.public_roadmap(public.locale) from public;
grant execute on function public.public_roadmap(public.locale) to anon, authenticated;
