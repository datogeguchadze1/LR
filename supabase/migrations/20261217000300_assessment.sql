-- CodeCraft: exercises, knowledge checks, exams and learning projects.
-- Answer keys and solutions are admin-only tables; grading of deterministic
-- answers happens in security-definer functions (see 0005_learning_functions).

create type public.exercise_type as enum (
  'coding', 'multiple_choice', 'fill_blanks', 'debugging',
  'predict_output', 'refactoring', 'challenge', 'real_world'
);
create type public.exam_kind as enum ('quick_quiz', 'topic', 'practical', 'final');
create type public.question_type as enum ('single_choice', 'multiple_choice', 'true_false', 'predict_output', 'fill_blanks');
create type public.project_kind as enum ('guided', 'independent', 'capstone');

-- Exercises --------------------------------------------------------------

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons (id) on delete cascade,
  slug public.slug not null unique,
  type public.exercise_type not null,
  difficulty public.difficulty not null default 'beginner',
  position int not null default 0,
  -- Null means: use the admin-configured default for the type and difficulty.
  xp_reward int check (xp_reward is null or xp_reward between 0 and 1000),
  -- Runtime for code exercises: 'browser' (Worker) or 'dom' (sandboxed iframe).
  runtime text not null default 'browser' check (runtime in ('browser', 'dom')),
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index exercises_lesson_idx on public.exercises (lesson_id, position);

create table public.exercise_translations (
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  locale public.locale not null,
  title text not null check (char_length(title) between 1 and 160),
  objective text not null default '',
  prompt jsonb not null default '{"blocks": []}'::jsonb,
  requirements text[] not null default '{}',
  starter_code text not null default '',
  -- Choices for multiple choice, template with ___ gaps for fill in the blanks.
  options jsonb not null default '[]'::jsonb,
  hints text[] not null default '{}',
  primary key (exercise_id, locale)
);

create table public.exercise_tests (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  -- 'unit': JS assertions run against the student's code; 'static': source checks.
  kind text not null default 'unit' check (kind in ('unit', 'static')),
  code text not null,
  mandatory boolean not null default true,
  position int not null default 0
);
create index exercise_tests_exercise_idx on public.exercise_tests (exercise_id, position);

create table public.exercise_answer_keys (
  exercise_id uuid primary key references public.exercises (id) on delete cascade,
  -- multiple_choice: {"correct": [0,2]}; fill_blanks: {"blanks": [["let","const"], ...]};
  -- predict_output: {"output": "..."}
  answer jsonb not null
);

create table public.exercise_solutions (
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  locale public.locale not null,
  solution_code text not null default '',
  explanation jsonb not null default '{"blocks": []}'::jsonb,
  primary key (exercise_id, locale)
);

-- Question banks and exams ----------------------------------------------

create table public.question_banks (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  direction_id uuid references public.directions (id) on delete cascade,
  module_id uuid references public.modules (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references public.question_banks (id) on delete cascade,
  type public.question_type not null,
  difficulty public.difficulty not null default 'beginner',
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now()
);
create index questions_bank_idx on public.questions (bank_id);

create table public.question_translations (
  question_id uuid not null references public.questions (id) on delete cascade,
  locale public.locale not null,
  prompt text not null,
  code text,
  options jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  primary key (question_id, locale)
);

create table public.question_answer_keys (
  question_id uuid primary key references public.questions (id) on delete cascade,
  -- choice: {"correct": [1]}; true_false: {"correct": [0]} (0 = true);
  -- predict_output: {"output": "..."}; fill_blanks: {"blanks": [["a","b"]]}
  correct jsonb not null,
  explanation jsonb not null default '{}'::jsonb -- {"en": "...", "ka": "..."}
);

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  kind public.exam_kind not null,
  direction_id uuid references public.directions (id) on delete cascade,
  module_id uuid references public.modules (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete cascade,
  question_count int not null default 10 check (question_count between 1 and 200),
  pass_threshold numeric(5, 2) not null default 70 check (pass_threshold between 0 and 100),
  shuffle_answers boolean not null default true,
  xp_reward int check (xp_reward is null or xp_reward between 0 and 5000),
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exam_translations (
  exam_id uuid not null references public.exams (id) on delete cascade,
  locale public.locale not null,
  title text not null,
  description text not null default '',
  primary key (exam_id, locale)
);

create table public.exam_banks (
  exam_id uuid not null references public.exams (id) on delete cascade,
  bank_id uuid not null references public.question_banks (id) on delete cascade,
  primary key (exam_id, bank_id)
);

-- Practical exams consist of exercises whose mandatory tests must all pass.
create table public.exam_tasks (
  exam_id uuid not null references public.exams (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  position int not null default 0,
  primary key (exam_id, exercise_id)
);

-- Inline knowledge checks attached to lessons draw from a lesson-scoped bank.

-- Learning projects (guided, independent, capstone) ----------------------

create table public.learning_projects (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  kind public.project_kind not null,
  direction_id uuid references public.directions (id) on delete cascade,
  module_id uuid references public.modules (id) on delete cascade,
  runtime text not null default 'browser' check (runtime in ('browser', 'dom', 'node')),
  -- Initial files: {"index.js": "...", "package.json": "..."}
  starter_files jsonb not null default '{}'::jsonb check (jsonb_typeof(starter_files) = 'object'),
  xp_reward int check (xp_reward is null or xp_reward between 0 and 10000),
  position int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.learning_project_translations (
  project_id uuid not null references public.learning_projects (id) on delete cascade,
  locale public.locale not null,
  title text not null,
  brief jsonb not null default '{"blocks": []}'::jsonb,
  requirements text[] not null default '{}',
  constraints text[] not null default '{}',
  evaluation_criteria text[] not null default '{}',
  -- Guided projects: [{"title": "...", "body": {...}, "hints": ["..."]}]
  steps jsonb not null default '[]'::jsonb,
  primary key (project_id, locale)
);

create table public.learning_project_tests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.learning_projects (id) on delete cascade,
  name text not null,
  -- 'unit': imports the student's module; 'structure': checks files exist;
  -- 'static': source checks.
  kind text not null default 'unit' check (kind in ('unit', 'structure', 'static')),
  target text not null default 'index.js',
  code text not null,
  mandatory boolean not null default true,
  position int not null default 0
);

create trigger exercises_touch before update on public.exercises for each row execute function private.touch_updated_at();
create trigger exams_touch before update on public.exams for each row execute function private.touch_updated_at();
create trigger learning_projects_touch before update on public.learning_projects for each row execute function private.touch_updated_at();

-- Privileges and RLS -----------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array[
    'exercises', 'exercise_translations', 'exercise_tests', 'exercise_answer_keys', 'exercise_solutions',
    'question_banks', 'questions', 'question_translations', 'question_answer_keys',
    'exams', 'exam_translations', 'exam_banks', 'exam_tasks',
    'learning_projects', 'learning_project_translations', 'learning_project_tests'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      t || '_admin_all', t);
  end loop;
end $$;

create function private.exercise_visible(e uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.exercises ex
    where ex.id = e and ex.status = 'published'
      and (ex.lesson_id is null or private.lesson_visible(ex.lesson_id))
  );
$$;

create function private.exam_visible(x uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.exams where id = x and status = 'published');
$$;

create function private.learning_project_visible(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.learning_projects where id = p and status = 'published');
$$;

grant execute on function private.exercise_visible(uuid), private.exam_visible(uuid),
  private.learning_project_visible(uuid) to authenticated;

create policy exercises_read on public.exercises for select to authenticated
  using (private.exercise_visible(id));
create policy exercise_translations_read on public.exercise_translations for select to authenticated
  using (private.exercise_visible(exercise_id));
-- Tests must reach the browser to run there; they contain no solutions.
create policy exercise_tests_read on public.exercise_tests for select to authenticated
  using (private.exercise_visible(exercise_id));
-- exercise_answer_keys, exercise_solutions, question_answer_keys: admin only.

create policy question_banks_read on public.question_banks for select to authenticated using (true);
create policy questions_read on public.questions for select to authenticated using (status = 'published');
create policy question_translations_read on public.question_translations for select to authenticated
  using (exists (select 1 from public.questions q where q.id = question_id and q.status = 'published'));

create policy exams_read on public.exams for select to authenticated using (status = 'published');
create policy exam_translations_read on public.exam_translations for select to authenticated
  using (private.exam_visible(exam_id));
create policy exam_banks_read on public.exam_banks for select to authenticated
  using (private.exam_visible(exam_id));
create policy exam_tasks_read on public.exam_tasks for select to authenticated
  using (private.exam_visible(exam_id));

create policy learning_projects_read on public.learning_projects for select to authenticated
  using (status = 'published');
create policy learning_project_translations_read on public.learning_project_translations for select to authenticated
  using (private.learning_project_visible(project_id));
create policy learning_project_tests_read on public.learning_project_tests for select to authenticated
  using (private.learning_project_visible(project_id));
