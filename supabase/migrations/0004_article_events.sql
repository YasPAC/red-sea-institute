-- Reads and shares of articles (anonymous counts, no personal data). Written by the website's server; read by staff.
create table public.article_events (
  id bigint generated always as identity primary key,
  article_id uuid not null references public.articles(id) on delete cascade,
  kind text not null check (kind in ('view','share')),
  channel text,
  created_at timestamptz not null default now()
);
create index article_events_article on public.article_events (article_id, kind, created_at desc);
alter table public.article_events enable row level security;
create policy "staff read events" on public.article_events for select to authenticated using (public.is_staff());

create or replace function public.article_stats()
returns table(article_id uuid, views bigint, shares bigint, views_7d bigint, views_30d bigint)
language sql stable security definer set search_path = public as $$
  select e.article_id,
    count(*) filter (where e.kind = 'view'),
    count(*) filter (where e.kind = 'share'),
    count(*) filter (where e.kind = 'view' and e.created_at > now() - interval '7 days'),
    count(*) filter (where e.kind = 'view' and e.created_at > now() - interval '30 days')
  from public.article_events e
  where public.is_staff()
  group by e.article_id;
$$;
revoke all on function public.article_stats() from public, anon;
grant execute on function public.article_stats() to authenticated;
