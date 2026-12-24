-- SQL exercises: the statements and their tests run in the browser with PostgreSQL compiled to WebAssembly.
alter table public.exercises drop constraint exercises_runtime_check;
alter table public.exercises
  add constraint exercises_runtime_check
  check (runtime in ('browser', 'dom', 'typescript', 'react', 'python', 'csharp', 'sql'));
