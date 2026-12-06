-- Daily reads, shares and website visits for the admin dashboard chart (editors and admins only).
create or replace function public.site_activity(days int default 30)
returns table(day date, reads bigint, shares bigint, visits bigint)
language sql stable security definer set search_path = public as $$
  select g::date,
    coalesce((select count(*) from public.article_events e where e.kind = 'view' and e.created_at::date = g::date), 0),
    coalesce((select count(*) from public.article_events e where e.kind = 'share' and e.created_at::date = g::date), 0),
    coalesce((select sum(s.views) from public.site_daily s where s.day = g::date), 0)::bigint
  from generate_series(current_date - (days - 1), current_date, interval '1 day') g
  where public.is_editor()
  order by 1;
$$;
revoke all on function public.site_activity(int) from public, anon;
grant execute on function public.site_activity(int) to authenticated;
