-- Contributors can see reads and shares of their own articles (and only those).
create or replace function public.my_article_stats()
returns table(article_id uuid, views bigint, shares bigint, views_7d bigint, views_30d bigint)
language sql stable security definer set search_path = public as $$
  with mine as (select id from public.articles where created_by = auth.uid()),
  raw as (
    select e.article_id,
      count(*) filter (where e.kind = 'view') v, count(*) filter (where e.kind = 'share') s,
      count(*) filter (where e.kind = 'view' and e.created_at > now() - interval '7 days') v7,
      count(*) filter (where e.kind = 'view' and e.created_at > now() - interval '30 days') v30
    from public.article_events e where e.article_id in (select id from mine) group by e.article_id
  ), old as (
    select d.article_id, sum(d.views) v, sum(d.shares) s from public.article_daily d where d.article_id in (select id from mine) group by d.article_id
  )
  select coalesce(r.article_id, o.article_id),
    coalesce(r.v, 0) + coalesce(o.v, 0), coalesce(r.s, 0) + coalesce(o.s, 0), coalesce(r.v7, 0), coalesce(r.v30, 0)
  from raw r full join old o on o.article_id = r.article_id;
$$;

create or replace function public.my_reads_by_day(days int default 30)
returns table(day date, reads bigint, shares bigint)
language sql stable security definer set search_path = public as $$
  select g::date, coalesce(count(e.*) filter (where e.kind = 'view'), 0), coalesce(count(e.*) filter (where e.kind = 'share'), 0)
  from generate_series(current_date - (days - 1), current_date, interval '1 day') g
  left join public.article_events e on e.created_at::date = g::date
    and e.article_id in (select id from public.articles where created_by = auth.uid())
  group by 1 order by 1;
$$;

create or replace function public.my_reads_by_country(days int default 30)
returns table(country text, reads bigint, shares bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(e.country, 'Unknown'), count(*) filter (where e.kind = 'view'), count(*) filter (where e.kind = 'share')
  from public.article_events e
  where e.article_id in (select id from public.articles where created_by = auth.uid())
    and e.created_at > now() - make_interval(days => days)
  group by 1 order by 2 desc, 3 desc limit 10;
$$;

-- the per-article breakdown is open to editors and to the article's own author
create or replace function public.article_breakdown(aid uuid)
returns json language sql stable security definer set search_path = public as $$
  select case when public.is_editor() or exists (select 1 from public.articles a where a.id = aid and a.created_by = auth.uid()) then json_build_object(
    'countries', coalesce((select json_agg(x) from (
      select coalesce(country, 'Unknown') as country, count(*) filter (where kind = 'view') as reads, count(*) filter (where kind = 'share') as shares
      from public.article_events where article_id = aid group by 1 order by 2 desc, 3 desc limit 10) x), '[]'::json),
    'channels', coalesce((select json_agg(x) from (
      select channel, count(*) as n from public.article_events where article_id = aid and kind = 'share' group by 1 order by 2 desc) x), '[]'::json)
  ) else null end;
$$;

revoke all on function public.my_article_stats() from public, anon;
revoke all on function public.my_reads_by_day(int) from public, anon;
revoke all on function public.my_reads_by_country(int) from public, anon;
grant execute on function public.my_article_stats() to authenticated;
grant execute on function public.my_reads_by_day(int) to authenticated;
grant execute on function public.my_reads_by_country(int) to authenticated;
