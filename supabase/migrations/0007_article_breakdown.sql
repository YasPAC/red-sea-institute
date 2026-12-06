-- Per-article detail for the admin: top countries and share channels (last 90 days of detail).
create or replace function public.article_breakdown(aid uuid)
returns json language sql stable security definer set search_path = public as $$
  select case when public.is_staff() then json_build_object(
    'countries', coalesce((select json_agg(x) from (
      select coalesce(country, 'Unknown') as country, count(*) filter (where kind = 'view') as reads, count(*) filter (where kind = 'share') as shares
      from public.article_events where article_id = aid group by 1 order by 2 desc, 3 desc limit 10) x), '[]'::json),
    'channels', coalesce((select json_agg(x) from (
      select channel, count(*) as n from public.article_events where article_id = aid and kind = 'share' group by 1 order by 2 desc) x), '[]'::json)
  ) else null end;
$$;
revoke all on function public.article_breakdown(uuid) from public, anon;
grant execute on function public.article_breakdown(uuid) to authenticated;
