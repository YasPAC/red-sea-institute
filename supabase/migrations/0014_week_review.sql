-- The last seven days in the same numbers as the yearly review (editors and admins only).
create or replace function public.week_review()
returns json language plpgsql stable security definer set search_path = public as $$
declare a timestamptz := now() - interval '7 days'; d date := current_date - 6; res json;
begin
  if not public.is_editor() then return null; end if;
  select json_build_object(
    'articles', (select count(*) from public.articles where status in ('published','scheduled') and published_at >= a and published_at <= now()),
    'videos', (select count(*) from public.videos where status = 'published' and published_at >= a and published_at <= now()),
    'events_held', (select count(*) from public.events where status = 'published' and starts_at >= a and starts_at <= now()),
    'events_upcoming', (select count(*) from public.events where status = 'published' and starts_at > now() and starts_at <= now() + interval '7 days'),
    'registrations', (select count(*) from public.registrations where created_at >= a),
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
revoke all on function public.week_review() from public, anon;
grant execute on function public.week_review() to authenticated;
