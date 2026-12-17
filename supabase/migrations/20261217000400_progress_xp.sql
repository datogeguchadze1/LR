-- CodeCraft: learning progress, XP ledger and the trusted learning functions.
-- Students never write these tables directly: every write goes through a
-- security-definer function below that validates input and awards XP at most once.

create type public.xp_source as enum ('lesson', 'exercise', 'exercise_bonus', 'exam', 'exam_bonus', 'project');

-- Configuration (admin-editable through app_config) --------------------------

insert into public.app_config (key, value, student_visible) values
  ('xp_rules', '{
    "exercise": {"beginner": 10, "intermediate": 20, "advanced": 35, "expert": 50},
    "typeMultiplier": {"coding": 1, "multiple_choice": 0.5, "fill_blanks": 0.5, "predict_output": 0.6,
                       "debugging": 1, "refactoring": 1.2, "challenge": 1.5, "real_world": 1.5},
    "allTestsBonusPercent": 20,
    "exam": {"quick_quiz": 20, "topic": 60, "practical": 100, "final": 300},
    "examPerfectBonusPercent": 25,
    "lesson": 5,
    "project": {"guided": 80, "independent": 150, "capstone": 500}
  }'::jsonb, true),
  ('xp_levels', '[0, 100, 250, 500, 850, 1300, 1900, 2600, 3500, 4600, 6000, 7700, 9700, 12000, 15000]'::jsonb, true),
  ('default_pass_threshold', '70'::jsonb, true),
  ('knowledge_check_threshold', '70'::jsonb, true);

-- Tables -----------------------------------------------------------------

create table public.lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  last_visited_at timestamptz not null default now(),
  read_at timestamptz,
  knowledge_check_passed_at timestamptz,
  completed_at timestamptz,
  primary key (user_id, lesson_id)
);
create index lesson_progress_recent_idx on public.lesson_progress (user_id, last_visited_at desc);

create table public.exercise_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  status text not null default 'attempted' check (status in ('attempted', 'passed')),
  attempts int not null default 0,
  solution_revealed boolean not null default false,
  -- Only the latest result is kept (no per-run history by design).
  last_result jsonb,
  passed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  exam_id uuid not null references public.exams (id) on delete cascade,
  question_ids uuid[] not null default '{}',
  -- {"<question id>": [2, 0, 1]} display order of the original option indexes
  option_orders jsonb not null default '{}'::jsonb,
  answers jsonb,
  results jsonb,
  score numeric(5, 2),
  passed boolean,
  started_at timestamptz not null default now(),
  submitted_at timestamptz
);
create index exam_attempts_user_idx on public.exam_attempts (user_id, exam_id, started_at desc);

create table public.learning_project_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid not null references public.learning_projects (id) on delete cascade,
  status text not null default 'started' check (status in ('started', 'passed')),
  last_result jsonb,
  passed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

create table public.xp_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  source public.xp_source not null,
  source_id uuid not null,
  amount int not null check (amount > 0),
  reason text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, source, source_id)
);
create index xp_transactions_user_idx on public.xp_transactions (user_id, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['lesson_progress', 'exercise_progress', 'exam_attempts', 'learning_project_progress', 'xp_transactions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()))',
      t || '_read', t);
  end loop;
end $$;
-- No insert/update/delete grants: the functions below are the only writers.
-- The admin has read access for statistics and no way to edit XP balances.

-- Internal helpers -------------------------------------------------------

create function private.require_active_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from public.profiles where id = uid and status = 'active') then
    raise exception 'account suspended' using errcode = '42501';
  end if;
  return uid;
end;
$$;

create function private.config(k text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select value from public.app_config where key = k;
$$;

-- Inserts an XP transaction once. Returns the amount awarded (0 if already awarded).
create function private.award_xp(
  p_user uuid, p_source public.xp_source, p_source_id uuid, p_amount int, p_reason text
) returns int
language plpgsql security definer set search_path = '' as $$
declare inserted int;
begin
  if p_amount is null or p_amount <= 0 then
    return 0;
  end if;
  insert into public.xp_transactions (user_id, source, source_id, amount, reason)
  values (p_user, p_source, p_source_id, p_amount, left(p_reason, 200))
  on conflict (user_id, source, source_id) do nothing;
  get diagnostics inserted = row_count;
  return case when inserted > 0 then p_amount else 0 end;
end;
$$;

create function private.exercise_base_xp(p_exercise uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(
    e.xp_reward,
    round(
      coalesce((private.config('xp_rules') -> 'exercise' ->> e.difficulty::text)::numeric, 10)
      * coalesce((private.config('xp_rules') -> 'typeMultiplier' ->> e.type::text)::numeric, 1)
    )::int
  )
  from public.exercises e where e.id = p_exercise;
$$;

-- Normalises program output for predict-the-output comparisons:
-- unify line endings, drop trailing whitespace per line and surrounding blank lines.
create function private.normalize_output(s text) returns text
language sql immutable as $$
  select btrim(regexp_replace(replace(coalesce(s, ''), E'\r\n', E'\n'), '[ \t]+(\n|$)', '\1', 'g'), E'\n ');
$$;

-- Compares a submitted answer against an answer key.
create function private.answer_is_correct(p_type text, p_key jsonb, p_answer jsonb) returns boolean
language plpgsql immutable as $$
declare
  i int;
  given text;
begin
  if p_answer is null then
    return false;
  end if;
  if p_type in ('single_choice', 'multiple_choice', 'true_false') then
    return (
      select coalesce(array_agg(v::int order by v::int), '{}') from jsonb_array_elements_text(coalesce(p_key -> 'correct', '[]')) v
    ) = (
      select coalesce(array_agg(distinct v::int order by v::int), '{}') from jsonb_array_elements_text(coalesce(p_answer -> 'selected', '[]')) v
    );
  elsif p_type = 'predict_output' then
    return private.normalize_output(p_key ->> 'output') = private.normalize_output(p_answer ->> 'output');
  elsif p_type = 'fill_blanks' then
    if jsonb_array_length(coalesce(p_key -> 'blanks', '[]')) <> jsonb_array_length(coalesce(p_answer -> 'blanks', '[]')) then
      return false;
    end if;
    for i in 0 .. jsonb_array_length(p_key -> 'blanks') - 1 loop
      given := btrim(p_answer -> 'blanks' ->> i);
      if not exists (
        select 1 from jsonb_array_elements_text(p_key -> 'blanks' -> i) alt where btrim(alt) = given
      ) then
        return false;
      end if;
    end loop;
    return true;
  end if;
  return false;
end;
$$;

-- Lesson completion ------------------------------------------------------

create function private.refresh_lesson_completion(p_user uuid, p_lesson uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  rule jsonb;
  prog public.lesson_progress;
  required uuid[];
  done boolean := true;
begin
  select completion_rule into rule from public.lessons where id = p_lesson;
  select * into prog from public.lesson_progress where user_id = p_user and lesson_id = p_lesson;
  if prog.user_id is null then
    return false;
  end if;
  if prog.completed_at is not null then
    return true;
  end if;

  if coalesce((rule ->> 'read')::boolean, false) and prog.read_at is null then
    done := false;
  end if;
  if coalesce((rule ->> 'knowledgeCheck')::boolean, false) and prog.knowledge_check_passed_at is null then
    done := false;
  end if;

  if rule ? 'exercises' then
    if jsonb_typeof(rule -> 'exercises') = 'string' and rule ->> 'exercises' = 'all' then
      select array_agg(id) into required from public.exercises
      where lesson_id = p_lesson and status = 'published';
    elsif jsonb_typeof(rule -> 'exercises') = 'array' then
      -- Required exercises are listed by slug.
      select array_agg(e.id) into required
      from jsonb_array_elements_text(rule -> 'exercises') v
      join public.exercises e on e.slug = v;
    end if;
    if required is not null and exists (
      select 1 from unnest(required) r(id)
      where not exists (
        select 1 from public.exercise_progress ep
        where ep.user_id = p_user and ep.exercise_id = r.id and ep.status = 'passed'
      )
    ) then
      done := false;
    end if;
  end if;

  if done then
    update public.lesson_progress set completed_at = now()
    where user_id = p_user and lesson_id = p_lesson;
    perform private.award_xp(p_user, 'lesson', p_lesson,
      coalesce((private.config('xp_rules') ->> 'lesson')::int, 0), 'Lesson completed');
  end if;
  return done;
end;
$$;

create function public.record_lesson_visit(p_lesson uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_active_user();
begin
  if not private.lesson_visible(p_lesson) then
    raise exception 'lesson not found' using errcode = 'P0002';
  end if;
  insert into public.lesson_progress (user_id, lesson_id) values (uid, p_lesson)
  on conflict (user_id, lesson_id) do update set last_visited_at = now();
end;
$$;

create function public.mark_lesson_read(p_lesson uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_active_user();
begin
  if not private.lesson_visible(p_lesson) then
    raise exception 'lesson not found' using errcode = 'P0002';
  end if;
  insert into public.lesson_progress (user_id, lesson_id, read_at) values (uid, p_lesson, now())
  on conflict (user_id, lesson_id) do update
    set read_at = coalesce(public.lesson_progress.read_at, now()), last_visited_at = now();
  return private.refresh_lesson_completion(uid, p_lesson);
end;
$$;

-- Knowledge check: all published questions of the lesson's bank, graded here.
-- p_answers: {"<question id>": {"selected": [..]} | {"output": ".."} | {"blanks": [..]}}
create function public.submit_knowledge_check(p_lesson uuid, p_answers jsonb, p_locale public.locale default 'en')
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  total int := 0;
  correct int := 0;
  ok boolean;
  q record;
  results jsonb := '[]'::jsonb;
  threshold numeric := coalesce((private.config('knowledge_check_threshold'))::text::numeric, 70);
  score numeric;
  passed boolean;
begin
  if not private.lesson_visible(p_lesson) then
    raise exception 'lesson not found' using errcode = 'P0002';
  end if;
  for q in
    select qu.id, qu.type, k.correct as key, k.explanation
    from public.questions qu
    join public.question_banks b on b.id = qu.bank_id and b.lesson_id = p_lesson
    join public.question_answer_keys k on k.question_id = qu.id
    where qu.status = 'published'
  loop
    total := total + 1;
    ok := private.answer_is_correct(q.type::text, q.key, p_answers -> q.id::text);
    if ok then correct := correct + 1; end if;
    results := results || jsonb_build_object(
      'questionId', q.id, 'correct', ok, 'key', q.key,
      'explanation', coalesce(q.explanation ->> p_locale::text, q.explanation ->> 'en', ''));
  end loop;
  if total = 0 then
    raise exception 'lesson has no knowledge check' using errcode = 'P0002';
  end if;
  score := round(correct * 100.0 / total, 2);
  passed := score >= threshold;

  insert into public.lesson_progress (user_id, lesson_id) values (uid, p_lesson)
  on conflict (user_id, lesson_id) do nothing;
  if passed then
    update public.lesson_progress
      set knowledge_check_passed_at = coalesce(knowledge_check_passed_at, now())
    where user_id = uid and lesson_id = p_lesson;
  end if;

  return jsonb_build_object(
    'score', score, 'passed', passed, 'threshold', threshold, 'results', results,
    'lessonCompleted', private.refresh_lesson_completion(uid, p_lesson));
end;
$$;

-- Exercises --------------------------------------------------------------

create function private.finish_exercise(p_user uuid, p_exercise uuid, p_passed boolean, p_all_tests boolean, p_result jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  ex public.exercises;
  prog public.exercise_progress;
  base int;
  awarded int := 0;
  bonus int := 0;
begin
  select * into ex from public.exercises where id = p_exercise;
  insert into public.exercise_progress (user_id, exercise_id, attempts, last_result)
  values (p_user, p_exercise, 1, p_result)
  on conflict (user_id, exercise_id) do update
    set attempts = public.exercise_progress.attempts + 1, last_result = p_result, updated_at = now()
  returning * into prog;

  if p_passed then
    update public.exercise_progress
      set status = 'passed', passed_at = coalesce(passed_at, now())
    where user_id = p_user and exercise_id = p_exercise
    returning * into prog;

    if not prog.solution_revealed then
      base := private.exercise_base_xp(p_exercise);
      awarded := private.award_xp(p_user, 'exercise', p_exercise, base, 'Exercise passed');
      if p_all_tests then
        bonus := private.award_xp(p_user, 'exercise_bonus', p_exercise,
          round(base * coalesce((private.config('xp_rules') ->> 'allTestsBonusPercent')::numeric, 0) / 100)::int,
          'All optional tests passed');
      end if;
    end if;
    if ex.lesson_id is not null then
      perform private.refresh_lesson_completion(p_user, ex.lesson_id);
    end if;
  end if;

  return jsonb_build_object(
    'passed', p_passed, 'xpAwarded', awarded + bonus,
    'solutionRevealed', prog.solution_revealed, 'status', prog.status);
end;
$$;

-- Deterministic exercise types are graded here against the admin-only key.
create function public.submit_exercise_answer(p_exercise uuid, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  ex public.exercises;
  v_key jsonb;
  ok boolean;
  qtype text;
begin
  select * into ex from public.exercises where id = p_exercise;
  if ex.id is null or not private.exercise_visible(p_exercise) then
    raise exception 'exercise not found' using errcode = 'P0002';
  end if;
  if ex.type not in ('multiple_choice', 'fill_blanks', 'predict_output') then
    raise exception 'exercise type % is graded by tests', ex.type using errcode = '22023';
  end if;
  select answer into v_key from public.exercise_answer_keys where exercise_id = p_exercise;
  qtype := case ex.type when 'multiple_choice' then 'multiple_choice' else ex.type::text end;
  ok := private.answer_is_correct(qtype, v_key, p_answer);
  -- The all-tests bonus applies to code exercises only.
  return private.finish_exercise(uid, p_exercise, ok, false, jsonb_build_object('answer', p_answer, 'correct', ok))
    || jsonb_build_object('correct', ok);
end;
$$;

-- Code exercises run their tests in the browser. The server checks that every
-- mandatory test of this exercise is reported as passed; it cannot verify that
-- the tests really ran (documented limitation, see docs/SECURITY.md).
-- p_results: {"tests": [{"id": "<test id>", "passed": true, "message": "..."}]}
create function public.record_exercise_run(p_exercise uuid, p_results jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  ex public.exercises;
  mandatory_ok boolean;
  all_ok boolean;
begin
  select * into ex from public.exercises where id = p_exercise;
  if ex.id is null or not private.exercise_visible(p_exercise) then
    raise exception 'exercise not found' using errcode = 'P0002';
  end if;
  if ex.type in ('multiple_choice', 'fill_blanks', 'predict_output') then
    raise exception 'exercise type % is graded by answer', ex.type using errcode = '22023';
  end if;
  if jsonb_typeof(p_results -> 'tests') <> 'array' or pg_column_size(p_results) > 65536 then
    raise exception 'invalid results' using errcode = '22023';
  end if;

  select bool_and(coalesce(r.passed, false)) into mandatory_ok
  from public.exercise_tests t
  left join lateral (
    select (x ->> 'passed')::boolean as passed
    from jsonb_array_elements(p_results -> 'tests') x where x ->> 'id' = t.id::text limit 1
  ) r on true
  where t.exercise_id = p_exercise and t.mandatory;

  select bool_and(coalesce(r.passed, false)) into all_ok
  from public.exercise_tests t
  left join lateral (
    select (x ->> 'passed')::boolean as passed
    from jsonb_array_elements(p_results -> 'tests') x where x ->> 'id' = t.id::text limit 1
  ) r on true
  where t.exercise_id = p_exercise;

  -- An exercise without tests cannot be passed automatically.
  mandatory_ok := coalesce(mandatory_ok, false);
  return private.finish_exercise(uid, p_exercise, mandatory_ok, mandatory_ok and coalesce(all_ok, false), p_results);
end;
$$;

-- Reveals the final solution. From then on the exercise gives no XP.
create function public.reveal_solution(p_exercise uuid, p_locale public.locale default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  sol record;
  v_key jsonb;
begin
  if not private.exercise_visible(p_exercise) then
    raise exception 'exercise not found' using errcode = 'P0002';
  end if;
  insert into public.exercise_progress (user_id, exercise_id, solution_revealed)
  values (uid, p_exercise, true)
  on conflict (user_id, exercise_id) do update set solution_revealed = true, updated_at = now();

  select s.solution_code, s.explanation into sol from public.exercise_solutions s
  where s.exercise_id = p_exercise order by (s.locale = p_locale) desc, (s.locale = 'en') desc limit 1;
  select answer into v_key from public.exercise_answer_keys where exercise_id = p_exercise;

  return jsonb_build_object(
    'solutionCode', coalesce(sol.solution_code, ''),
    'explanation', coalesce(sol.explanation, '{"blocks": []}'::jsonb),
    'answerKey', v_key);
end;
$$;

-- Exams ------------------------------------------------------------------

create function public.start_exam(p_exam uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  ex public.exams;
  picked uuid[];
  orders jsonb := '{}'::jsonb;
  q record;
  attempt uuid;
begin
  select * into ex from public.exams where id = p_exam and status = 'published';
  if ex.id is null then
    raise exception 'exam not found' using errcode = 'P0002';
  end if;

  if ex.kind <> 'practical' then
    select array_agg(id) into picked from (
      select qu.id from public.questions qu
      join public.exam_banks eb on eb.bank_id = qu.bank_id and eb.exam_id = p_exam
      where qu.status = 'published'
      order by random()
      limit ex.question_count
    ) s;
    if picked is null then
      raise exception 'exam has no questions' using errcode = 'P0002';
    end if;

    for q in
      select qt.question_id, jsonb_array_length(qt.options) as n, qu.type
      from public.question_translations qt join public.questions qu on qu.id = qt.question_id
      where qt.question_id = any (picked) and qt.locale = 'en'
    loop
      if q.n > 0 then
        orders := orders || jsonb_build_object(q.question_id::text, (
          select jsonb_agg(i order by case when ex.shuffle_answers and q.type <> 'true_false' then random() else i end)
          from generate_series(0, q.n - 1) i));
      end if;
    end loop;
  end if;

  insert into public.exam_attempts (user_id, exam_id, question_ids, option_orders)
  values (uid, p_exam, coalesce(picked, '{}'), orders)
  returning id into attempt;
  return attempt;
end;
$$;

create function private.finish_exam(p_user uuid, p_exam uuid, p_score numeric, p_passed boolean) returns int
language plpgsql security definer set search_path = '' as $$
declare
  ex public.exams;
  base int;
  awarded int := 0;
begin
  select * into ex from public.exams where id = p_exam;
  if p_passed then
    base := coalesce(ex.xp_reward, (private.config('xp_rules') -> 'exam' ->> ex.kind::text)::int, 0);
    awarded := private.award_xp(p_user, 'exam', p_exam, base, 'Exam passed');
    if p_score >= 100 then
      awarded := awarded + private.award_xp(p_user, 'exam_bonus', p_exam,
        round(base * coalesce((private.config('xp_rules') ->> 'examPerfectBonusPercent')::numeric, 0) / 100)::int,
        'Perfect exam score');
    end if;
  end if;
  return awarded;
end;
$$;

create function public.submit_exam(p_attempt uuid, p_answers jsonb, p_locale public.locale default 'en') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  att public.exam_attempts;
  ex public.exams;
  total int;
  correct int := 0;
  ok boolean;
  q record;
  v_results jsonb := '[]'::jsonb;
  v_score numeric;
  v_passed boolean;
  xp int;
begin
  select * into att from public.exam_attempts where id = p_attempt and user_id = uid for update;
  if att.id is null then
    raise exception 'attempt not found' using errcode = 'P0002';
  end if;
  if att.submitted_at is not null then
    raise exception 'attempt already submitted' using errcode = '22023';
  end if;
  select * into ex from public.exams where id = att.exam_id;
  if ex.kind = 'practical' then
    raise exception 'practical exams are submitted with test results' using errcode = '22023';
  end if;

  total := coalesce(array_length(att.question_ids, 1), 0);
  for q in
    select qu.id, qu.type, k.correct as key, k.explanation
    from unnest(att.question_ids) with ordinality as a(id, ord)
    join public.questions qu on qu.id = a.id
    join public.question_answer_keys k on k.question_id = qu.id
    order by a.ord
  loop
    ok := private.answer_is_correct(q.type::text, q.key, p_answers -> q.id::text);
    if ok then correct := correct + 1; end if;
    v_results := v_results || jsonb_build_object(
      'questionId', q.id, 'correct', ok, 'key', q.key, 'given', p_answers -> q.id::text,
      'explanation', coalesce(q.explanation ->> p_locale::text, q.explanation ->> 'en', ''));
  end loop;

  v_score := case when total > 0 then round(correct * 100.0 / total, 2) else 0 end;
  v_passed := v_score >= ex.pass_threshold;
  update public.exam_attempts
    set answers = p_answers, results = v_results, score = v_score, passed = v_passed, submitted_at = now()
  where id = p_attempt;
  xp := private.finish_exam(uid, ex.id, v_score, v_passed);

  return jsonb_build_object('score', v_score, 'passed', v_passed, 'threshold', ex.pass_threshold,
    'correct', correct, 'total', total, 'results', v_results, 'xpAwarded', xp);
end;
$$;

-- Practical exam: every mandatory test of every task must be reported as passed.
-- p_results: {"<exercise id>": {"tests": [{"id": "...", "passed": true}]}}
create function public.submit_practical_exam(p_exam uuid, p_results jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  ex public.exams;
  failing int;
  task_count int;
  v_score numeric;
  v_passed boolean;
  xp int;
begin
  select * into ex from public.exams where id = p_exam and status = 'published' and kind = 'practical';
  if ex.id is null then
    raise exception 'exam not found' using errcode = 'P0002';
  end if;
  if pg_column_size(p_results) > 262144 then
    raise exception 'invalid results' using errcode = '22023';
  end if;

  select count(*) into task_count from public.exam_tasks where exam_id = p_exam;
  select count(*) into failing
  from public.exam_tasks et
  join public.exercise_tests t on t.exercise_id = et.exercise_id and t.mandatory
  where et.exam_id = p_exam and not coalesce((
    select (x ->> 'passed')::boolean
    from jsonb_array_elements(p_results -> et.exercise_id::text -> 'tests') x
    where x ->> 'id' = t.id::text limit 1), false);

  v_passed := task_count > 0 and failing = 0;
  v_score := case when v_passed then 100 else 0 end;
  insert into public.exam_attempts (user_id, exam_id, answers, score, passed, submitted_at)
  values (uid, p_exam, p_results, v_score, v_passed, now());
  xp := private.finish_exam(uid, p_exam, v_score, v_passed);
  return jsonb_build_object('passed', v_passed, 'failingTests', failing, 'xpAwarded', xp);
end;
$$;

-- Learning projects ------------------------------------------------------

create function public.record_project_run(p_project uuid, p_results jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  pr public.learning_projects;
  mandatory_ok boolean;
  awarded int := 0;
begin
  select * into pr from public.learning_projects where id = p_project and status = 'published';
  if pr.id is null then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if jsonb_typeof(p_results -> 'tests') <> 'array' or pg_column_size(p_results) > 131072 then
    raise exception 'invalid results' using errcode = '22023';
  end if;

  select bool_and(coalesce((
    select (x ->> 'passed')::boolean from jsonb_array_elements(p_results -> 'tests') x
    where x ->> 'id' = t.id::text limit 1), false))
  into mandatory_ok
  from public.learning_project_tests t where t.project_id = p_project and t.mandatory;
  mandatory_ok := coalesce(mandatory_ok, false);

  insert into public.learning_project_progress (user_id, project_id, last_result)
  values (uid, p_project, p_results)
  on conflict (user_id, project_id) do update set last_result = p_results, updated_at = now();

  if mandatory_ok then
    update public.learning_project_progress set status = 'passed', passed_at = coalesce(passed_at, now())
    where user_id = uid and project_id = p_project;
    awarded := private.award_xp(uid, 'project', p_project,
      coalesce(pr.xp_reward, (private.config('xp_rules') -> 'project' ->> pr.kind::text)::int, 0),
      'Project requirements met');
  end if;
  return jsonb_build_object('passed', mandatory_ok, 'xpAwarded', awarded);
end;
$$;

-- XP summary -------------------------------------------------------------

create function public.xp_summary(p_user uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  target uuid := coalesce(p_user, auth.uid());
  total int;
  levels jsonb := coalesce(private.config('xp_levels'), '[0]'::jsonb);
  lvl int := 1;
  i int;
begin
  if target is null or (target <> auth.uid() and not public.is_admin()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select coalesce(sum(amount), 0) into total from public.xp_transactions where user_id = target;
  for i in 0 .. jsonb_array_length(levels) - 1 loop
    if total >= (levels ->> i)::int then lvl := i + 1; end if;
  end loop;
  return jsonb_build_object(
    'total', total, 'level', lvl,
    'levelStart', (levels ->> (lvl - 1))::int,
    'nextLevelAt', case when lvl < jsonb_array_length(levels) then (levels ->> lvl)::int end);
end;
$$;

-- Grants -----------------------------------------------------------------

revoke all on function
  private.require_active_user(), private.config(text),
  private.award_xp(uuid, public.xp_source, uuid, int, text),
  private.exercise_base_xp(uuid), private.refresh_lesson_completion(uuid, uuid),
  private.finish_exercise(uuid, uuid, boolean, boolean, jsonb), private.finish_exam(uuid, uuid, numeric, boolean)
from public, anon, authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'public.record_lesson_visit(uuid)',
    'public.mark_lesson_read(uuid)',
    'public.submit_knowledge_check(uuid, jsonb, public.locale)',
    'public.submit_exercise_answer(uuid, jsonb)',
    'public.record_exercise_run(uuid, jsonb)',
    'public.reveal_solution(uuid, public.locale)',
    'public.start_exam(uuid)',
    'public.submit_exam(uuid, jsonb, public.locale)',
    'public.submit_practical_exam(uuid, jsonb)',
    'public.record_project_run(uuid, jsonb)',
    'public.xp_summary(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
