-- Guided projects: one program that grows over several steps. The code runs in the
-- browser with the runners of the lesson exercises, and every test belongs to a step.

alter table public.learning_projects drop constraint learning_projects_runtime_check;
alter table public.learning_projects
  add constraint learning_projects_runtime_check
  check (runtime in ('browser', 'dom', 'node', 'typescript', 'react', 'python', 'csharp', 'sql')),
  add column difficulty public.difficulty not null default 'beginner',
  add column estimated_minutes int not null default 60 check (estimated_minutes between 1 and 6000);

alter table public.learning_project_tests drop constraint learning_project_tests_kind_check;
alter table public.learning_project_tests
  add constraint learning_project_tests_kind_check check (kind in ('unit', 'structure', 'static', 'types')),
  -- Counted from 1, like the steps on the page.
  add column step int not null default 1 check (step between 1 and 50);

-- The code after each step. Students get it only through reveal_project_solution.
create table public.learning_project_solutions (
  project_id uuid not null references public.learning_projects (id) on delete cascade,
  step int not null check (step between 1 and 50),
  code text not null,
  primary key (project_id, step)
);
alter table public.learning_project_solutions enable row level security;
revoke all on public.learning_project_solutions from anon, authenticated;
grant select, insert, update, delete on public.learning_project_solutions to authenticated;
create policy learning_project_solutions_admin_all on public.learning_project_solutions
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.learning_project_progress
  add column code text check (char_length(code) <= 100000),
  add column solution_revealed boolean not null default false;

create function public.save_project_code(p_project uuid, p_code text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  saved timestamptz;
begin
  if not private.learning_project_visible(p_project) then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if p_code is null or char_length(p_code) > 100000 then
    raise exception 'invalid code' using errcode = '22023';
  end if;
  insert into public.learning_project_progress (user_id, project_id, code)
  values (uid, p_project, p_code)
  on conflict (user_id, project_id) do update set code = p_code, updated_at = now()
  returning updated_at into saved;
  return saved;
end;
$$;

create function public.reveal_project_solution(p_project uuid, p_step int) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  v_code text;
begin
  if not private.learning_project_visible(p_project) then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  select code into v_code from public.learning_project_solutions
  where project_id = p_project and step = p_step;
  if v_code is null then
    raise exception 'solution not found' using errcode = 'P0002';
  end if;
  insert into public.learning_project_progress (user_id, project_id, solution_revealed)
  values (uid, p_project, true)
  on conflict (user_id, project_id) do update set solution_revealed = true, updated_at = now();
  return v_code;
end;
$$;

-- As before, but without XP once a solution was revealed, and with the state of the project in the answer.
create or replace function public.record_project_run(p_project uuid, p_results jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_active_user();
  pr public.learning_projects;
  prog public.learning_project_progress;
  mandatory_ok boolean;
  awarded int := 0;
begin
  select * into pr from public.learning_projects where id = p_project and status = 'published';
  if pr.id is null then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if coalesce(jsonb_typeof(p_results -> 'tests'), '') <> 'array' or pg_column_size(p_results) > 131072 then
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
  end if;
  select * into prog from public.learning_project_progress where user_id = uid and project_id = p_project;

  if mandatory_ok and not prog.solution_revealed then
    awarded := private.award_xp(uid, 'project', p_project,
      coalesce(pr.xp_reward, (private.config('xp_rules') -> 'project' ->> pr.kind::text)::int, 0),
      'Project requirements met');
  end if;
  return jsonb_build_object('passed', mandatory_ok, 'xpAwarded', awarded,
    'solutionRevealed', prog.solution_revealed, 'status', prog.status);
end;
$$;

revoke all on function public.save_project_code(uuid, text), public.reveal_project_solution(uuid, int)
  from public, anon;
grant execute on function public.save_project_code(uuid, text), public.reveal_project_solution(uuid, int)
  to authenticated;
