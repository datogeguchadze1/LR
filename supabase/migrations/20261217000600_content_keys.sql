-- Stable keys so curriculum imports update existing rows instead of duplicating them.

alter table public.questions add column key text check (key is null or key ~ '^[a-z0-9-]{1,80}$');
alter table public.questions add column position int not null default 0;
create unique index questions_bank_key on public.questions (bank_id, key);

alter table public.exercise_tests add column key text check (key is null or key ~ '^[a-z0-9-]{1,80}$');
create unique index exercise_tests_key on public.exercise_tests (exercise_id, key);

alter table public.learning_project_tests add column key text check (key is null or key ~ '^[a-z0-9-]{1,80}$');
create unique index learning_project_tests_key on public.learning_project_tests (project_id, key);
