-- Website visits (one per browser session, anonymous, summed per day and country) and the yearly review.
create table public.site_daily (
  day date not null,
  country text not null default '',
  views int not null default 0,
  primary key (day, country)
);
alter table public.site_daily enable row level security;
create policy "editors read site_daily" on public.site_daily for select to authenticated using (public.is_editor());

create or replace function public.bump_site_visit(c text) returns void
language sql security definer set search_path = public as $$
  insert into public.site_daily (day, country, views) values (current_date, coalesce(c, ''), 1)
  on conflict (day, country) do update set views = public.site_daily.views + 1;
$$;
revoke all on function public.bump_site_visit(text) from public, anon, authenticated;

create or replace function public.year_review(y int)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  a timestamptz := make_timestamptz(y, 1, 1, 0, 0, 0, 'UTC');
  b timestamptz := make_timestamptz(y + 1, 1, 1, 0, 0, 0, 'UTC');
  res json;
begin
  if not public.is_editor() then return null; end if;
  select json_build_object(
    'outputs', coalesce((select json_agg(x order by x.n desc) from (
      select type, count(*) n from public.articles
      where status in ('published','scheduled') and published_at >= a and published_at < b and published_at <= now() group by type) x), '[]'::json),
    'videos', (select count(*) from public.videos where status = 'published' and published_at >= a and published_at < b and published_at <= now()),
    'events_held', (select count(*) from public.events where status = 'published' and starts_at >= a and starts_at < b and starts_at <= now()),
    'events_upcoming', (select count(*) from public.events where status = 'published' and starts_at >= a and starts_at < b and starts_at > now()),
    'registrations', (select count(*) from public.registrations where created_at >= a and created_at < b),
    'subscribers', (select count(*) from public.subscribers where created_at >= a and created_at < b),
    'messages', (select count(*) from public.contact_messages where created_at >= a and created_at < b),
    'reads', (select coalesce(sum(views), 0) from public.article_daily where day >= a::date and day < b::date)
           + (select count(*) from public.article_events where kind = 'view' and created_at >= a and created_at < b),
    'shares', (select coalesce(sum(shares), 0) from public.article_daily where day >= a::date and day < b::date)
           + (select count(*) from public.article_events where kind = 'share' and created_at >= a and created_at < b),
    'visits', (select coalesce(sum(views), 0) from public.site_daily where day >= a::date and day < b::date),
    'tracking_since', (select min(day) from public.site_daily),
    'monthly', (select json_agg(json_build_object('m', m,
        'reads', (select coalesce(sum(views), 0) from public.article_daily where day >= make_date(y, m, 1) and day < make_date(y, m, 1) + interval '1 month')
               + (select count(*) from public.article_events where kind = 'view' and created_at >= make_date(y, m, 1) and created_at < make_date(y, m, 1) + interval '1 month'),
        'visits', (select coalesce(sum(views), 0) from public.site_daily where day >= make_date(y, m, 1) and day < make_date(y, m, 1) + interval '1 month')) order by m)
      from generate_series(1, 12) m),
    'top', coalesce((select json_agg(t) from (
      select ar.id, ar.title, sum(r.v) reads from (
        select article_id, sum(views) v from public.article_daily where day >= a::date and day < b::date group by article_id
        union all select article_id, count(*) from public.article_events where kind = 'view' and created_at >= a and created_at < b group by article_id) r
      join public.articles ar on ar.id = r.article_id group by ar.id, ar.title order by 3 desc limit 5) t), '[]'::json),
    'countries', coalesce((select json_agg(t) from (
      select country, sum(v) reads from (
        select coalesce(nullif(country, ''), 'Unknown') country, sum(views) v from public.article_daily where day >= a::date and day < b::date group by 1
        union all select coalesce(country, 'Unknown'), count(*) from public.article_events where kind = 'view' and created_at >= a and created_at < b group by 1) r
      group by country order by 2 desc limit 8) t), '[]'::json),
    'first_year', (select extract(year from min(published_at))::int from public.articles where published_at is not null)
  ) into res;
  return res;
end $$;
revoke all on function public.year_review(int) from public, anon;
grant execute on function public.year_review(int) to authenticated;
