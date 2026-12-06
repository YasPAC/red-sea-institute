-- Same numbers as week_review, for any number of days back (editors and admins only).
create or replace function public.period_review(days int)
returns json language plpgsql stable security definer set search_path = public as $$
declare a timestamptz := now() - make_interval(days => days); d date := current_date - (days - 1); res json;
begin
  if not public.is_editor() then return null; end if;
  select json_build_object(
    'articles', (select count(*) from public.articles where status in ('published','scheduled') and published_at >= a and published_at <= now()),
    'videos', (select count(*) from public.videos where status = 'published' and published_at >= a and published_at <= now()),
    'subscribers', (select count(*) from public.subscribers where created_at >= a),
    'messages', (select count(*) from public.contact_messages where created_at >= a),
    'reads', (select coalesce(sum(views), 0) from public.article_daily where day >= d)
           + (select count(*) from public.article_events where kind = 'view' and created_at >= d),
    'shares', (select coalesce(sum(shares), 0) from public.article_daily where day >= d)
           + (select count(*) from public.article_events where kind = 'share' and created_at >= d),
    'visits', (select coalesce(sum(views), 0) from public.site_daily where day >= d),
    'tracking_since', (select min(day) from public.site_daily)
  ) into res;
  return res;
end $$;
revoke all on function public.period_review(int) from public, anon;
grant execute on function public.period_review(int) to authenticated;
