-- Empty folders of a project (folders that contain files are implied by file paths).
alter table public.projects
  add column folders text[] not null default '{}'
  check (cardinality(folders) <= 500);
