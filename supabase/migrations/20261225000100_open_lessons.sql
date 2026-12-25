-- Lessons are open: anyone can read published curriculum without an account.
-- Read access only. Answer keys, solutions, drafts, versions, exams, guided
-- projects and everything personal keep having no grant for anon.

grant usage on schema private to anon;
grant execute on function private.direction_visible(uuid), private.module_visible(uuid),
  private.topic_visible(uuid), private.lesson_visible(uuid), private.exercise_visible(uuid) to anon;

-- Same visibility rules as for students.
do $$
declare t text;
begin
  foreach t in array array[
    'directions', 'direction_translations', 'direction_prerequisites',
    'modules', 'module_translations', 'topics', 'topic_translations',
    'lessons', 'lesson_translations', 'lesson_prerequisites', 'lesson_related',
    'lesson_references'
  ] loop
    execute format('grant select on public.%I to anon', t);
    execute format('alter policy %I on public.%I to anon, authenticated', t || '_read', t);
  end loop;
end $$;

-- Exercises and questions: guests see only those that belong to a visible lesson.
-- Exercises and banks used by exams alone stay behind the sign-in.
grant select on public.exercises, public.exercise_translations, public.exercise_tests,
  public.question_banks, public.questions, public.question_translations to anon;

create policy exercises_read_guest on public.exercises for select to anon
  using (lesson_id is not null and private.exercise_visible(id));
create policy exercise_translations_read_guest on public.exercise_translations for select to anon
  using (exists (select 1 from public.exercises e where e.id = exercise_id));
create policy exercise_tests_read_guest on public.exercise_tests for select to anon
  using (exists (select 1 from public.exercises e where e.id = exercise_id));

create policy question_banks_read_guest on public.question_banks for select to anon
  using (lesson_id is not null and private.lesson_visible(lesson_id));
create policy questions_read_guest on public.questions for select to anon
  using (status = 'published' and exists (select 1 from public.question_banks b where b.id = bank_id));
create policy question_translations_read_guest on public.question_translations for select to anon
  using (exists (select 1 from public.questions q where q.id = question_id));
