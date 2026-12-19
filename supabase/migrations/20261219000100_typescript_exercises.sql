-- TypeScript exercises: the code is type-checked and compiled in the browser,
-- and 'types' tests assert what the compiler accepts or rejects.
alter table public.exercises drop constraint exercises_runtime_check;
alter table public.exercises
  add constraint exercises_runtime_check check (runtime in ('browser', 'dom', 'typescript'));

alter table public.exercise_tests drop constraint exercise_tests_kind_check;
alter table public.exercise_tests
  add constraint exercise_tests_kind_check check (kind in ('unit', 'static', 'types'));
