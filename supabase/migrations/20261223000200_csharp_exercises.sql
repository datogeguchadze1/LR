-- C# exercises: the code and its tests run in the browser with .NET compiled to WebAssembly.
alter table public.exercises drop constraint exercises_runtime_check;
alter table public.exercises
  add constraint exercises_runtime_check
  check (runtime in ('browser', 'dom', 'typescript', 'react', 'python', 'csharp'));
