-- Nightly clean-up: raw read/share rows older than 90 days are summed into one row per article, day and country, then deleted.
-- Keeps the database small however much traffic the site gets. All-time totals stay correct.
create table public.article_daily (
  article_id uuid not null references public.articles(id) on delete cascade,
  day date not null,
  country text not null default '',
  views int not null default 0,
  shares int not null default 0,
  primary key (article_id, day, country)
);
alter table public.article_daily enable row level security;
create policy "staff read daily" on public.article_daily for select to authenticated using (public.is_staff());

create or replace function public.rollup_article_events() returns void
language sql security definer set search_path = public as $$
  with old as (
    delete from public.article_events
    where created_at < now() - interval '90 days'
    returning article_id, created_at::date as day, coalesce(country, '') as country, kind
  )
  insert into public.article_daily (article_id, day, country, views, shares)
  select article_id, day, country, count(*) filter (where kind = 'view'), count(*) filter (where kind = 'share')
  from old group by 1, 2, 3
  on conflict (article_id, day, country) do update
    set views = public.article_daily.views + excluded.views, shares = public.article_daily.shares + excluded.shares;
$$;
revoke all on function public.rollup_article_events() from public, anon, authenticated;

create or replace function public.article_stats()
returns table(article_id uuid, views bigint, shares bigint, views_7d bigint, views_30d bigint)
language sql stable security definer set search_path = public as $$
  with raw as (
    select e.article_id,
      count(*) filter (where e.kind = 'view') v, count(*) filter (where e.kind = 'share') s,
      count(*) filter (where e.kind = 'view' and e.created_at > now() - interval '7 days') v7,
      count(*) filter (where e.kind = 'view' and e.created_at > now() - interval '30 days') v30
    from public.article_events e group by e.article_id
  ), old as (
    select d.article_id, sum(d.views) v, sum(d.shares) s from public.article_daily d group by d.article_id
  )
  select coalesce(r.article_id, o.article_id),
    coalesce(r.v, 0) + coalesce(o.v, 0), coalesce(r.s, 0) + coalesce(o.s, 0), coalesce(r.v7, 0), coalesce(r.v30, 0)
  from raw r full join old o on o.article_id = r.article_id
  where public.is_staff();
$$;
revoke all on function public.article_stats() from public, anon;
grant execute on function public.article_stats() to authenticated;

create extension if not exists pg_cron;
select cron.schedule('rollup-article-events', '30 3 * * *', 'select public.rollup_article_events()');
