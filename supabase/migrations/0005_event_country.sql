-- Country of each read/share (from the hosting provider's country header; no IP address is stored).
alter table public.article_events add column if not exists country text;
create index if not exists article_events_country on public.article_events (country, created_at desc);

create or replace function public.reads_by_country(days int default 30)
returns table(country text, reads bigint, shares bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(e.country, 'Unknown'),
    count(*) filter (where e.kind = 'view'),
    count(*) filter (where e.kind = 'share')
  from public.article_events e
  where public.is_staff() and e.created_at > now() - make_interval(days => days)
  group by 1 order by 2 desc, 3 desc limit 15;
$$;
revoke all on function public.reads_by_country(int) from public, anon;
grant execute on function public.reads_by_country(int) to authenticated;
