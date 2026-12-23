-- Python exercises: the code and its tests run in the browser with Pyodide,
-- which is CPython compiled to WebAssembly.
alter table public.exercises drop constraint exercises_runtime_check;
alter table public.exercises
  add constraint exercises_runtime_check
  check (runtime in ('browser', 'dom', 'typescript', 'react', 'python'));
