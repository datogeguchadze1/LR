-- React exercises: JSX is compiled in the browser and runs with React and
-- Testing Library inside the sandboxed iframe.
alter table public.exercises drop constraint exercises_runtime_check;
alter table public.exercises
  add constraint exercises_runtime_check check (runtime in ('browser', 'dom', 'typescript', 'react'));
