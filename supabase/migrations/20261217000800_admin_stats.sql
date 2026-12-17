-- Aggregated learning statistics for the admin. Read-only; refuses non-admins.
create function public.admin_student_stats(p_search text default null)
returns table (
  id uuid,
  email text,
  display_name text,
  status public.account_status,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  last_activity_at timestamptz,
  xp_total int,
  lessons_completed int,
  exercises_passed int,
  exams_passed int,
  exam_attempts int
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
  select p.id, p.email, p.display_name, p.status, p.created_at, u.last_sign_in_at,
    (select max(lp.last_visited_at) from public.lesson_progress lp where lp.user_id = p.id),
    coalesce((select sum(x.amount)::int from public.xp_transactions x where x.user_id = p.id), 0),
    (select count(*)::int from public.lesson_progress lp where lp.user_id = p.id and lp.completed_at is not null),
    (select count(*)::int from public.exercise_progress ep where ep.user_id = p.id and ep.status = 'passed'),
    (select count(distinct ea.exam_id)::int from public.exam_attempts ea where ea.user_id = p.id and ea.passed),
    (select count(*)::int from public.exam_attempts ea where ea.user_id = p.id and ea.submitted_at is not null)
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'student'
    and (p_search is null or p.email ilike '%' || p_search || '%' or p.display_name ilike '%' || p_search || '%')
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_student_stats(text) from public, anon;
grant execute on function public.admin_student_stats(text) to authenticated;
