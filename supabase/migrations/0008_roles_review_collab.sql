-- Roles (admin / editor / contributor), the review workflow for articles, per-article collaborators and live co-editing.

-- ───────── roles ─────────
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin','editor','contributor'));
alter table public.profiles alter column role set default 'contributor';

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email,
          case when (select count(*) from public.profiles) = 0 then 'admin' else 'contributor' end);
  return new;
end $$;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','editor'));
$$;

-- ───────── article workflow ─────────
alter table public.articles drop constraint if exists articles_status_check;
alter table public.articles add constraint articles_status_check
  check (status in ('draft','in_review','changes_requested','scheduled','published'));
alter table public.articles add column if not exists review_note text;
alter table public.articles add column if not exists submitted_at timestamptz;

create table if not exists public.article_collaborators (
  article_id uuid not null references public.articles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  added_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (article_id, user_id)
);

create or replace function public.can_edit_article(aid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_editor()
    or exists (select 1 from public.articles a where a.id = aid and a.created_by = auth.uid())
    or exists (select 1 from public.article_collaborators c where c.article_id = aid and c.user_id = auth.uid());
$$;

-- shared draft state for live co-editing (Yjs, base64)
create table if not exists public.article_docs (
  article_id uuid primary key references public.articles(id) on delete cascade,
  state text not null,
  updated_at timestamptz not null default now()
);

alter table public.article_collaborators enable row level security;
alter table public.article_docs enable row level security;

-- ───────── security rules ─────────
-- editors and admins manage all content; contributors only reach their own articles
do $$ declare t text; begin
  foreach t in array array['experts','events','event_speakers','videos','contact_messages','registrations','subscribers'] loop
    execute format('drop policy if exists "staff all" on public.%I', t);
    execute format('create policy "editors all" on public.%I for all to authenticated using (public.is_editor()) with check (public.is_editor())', t);
  end loop;
end $$;

drop policy if exists "staff all" on public.articles;
drop policy if exists "staff all" on public.article_authors;
create policy "editors all" on public.articles for all to authenticated using (public.is_editor()) with check (public.is_editor());
create policy "editors all" on public.article_authors for all to authenticated using (public.is_editor()) with check (public.is_editor());

create policy "contributor read own" on public.articles for select to authenticated using (public.can_edit_article(id));
create policy "contributor insert" on public.articles for insert to authenticated
  with check (public.is_staff() and created_by = auth.uid() and status in ('draft','in_review') and featured = false);
create policy "contributor update" on public.articles for update to authenticated
  using (public.can_edit_article(id) and status in ('draft','changes_requested'))
  with check (status in ('draft','in_review','changes_requested') and featured = false);
create policy "contributor delete" on public.articles for delete to authenticated
  using (created_by = auth.uid() and status in ('draft','changes_requested'));

create policy "contributor authors" on public.article_authors for all to authenticated
  using (public.can_edit_article(article_id)) with check (public.can_edit_article(article_id));

create policy "staff read experts" on public.experts for select to authenticated using (public.is_staff());
create policy "staff read profiles" on public.profiles for select to authenticated using (public.is_staff());

create policy "read collaborators" on public.article_collaborators for select to authenticated using (public.can_edit_article(article_id));
create policy "add collaborators" on public.article_collaborators for insert to authenticated
  with check (public.is_editor() or exists (select 1 from public.articles a where a.id = article_id and a.created_by = auth.uid()));
create policy "remove collaborators" on public.article_collaborators for delete to authenticated
  using (public.is_editor() or exists (select 1 from public.articles a where a.id = article_id and a.created_by = auth.uid()));

create policy "doc read" on public.article_docs for select to authenticated using (public.can_edit_article(article_id));
create policy "doc write" on public.article_docs for insert to authenticated with check (public.can_edit_article(article_id));
create policy "doc update" on public.article_docs for update to authenticated using (public.can_edit_article(article_id)) with check (public.can_edit_article(article_id));

-- statistics are for editors only
drop policy if exists "staff read events" on public.article_events;
create policy "editors read events" on public.article_events for select to authenticated using (public.is_editor());
drop policy if exists "staff read daily" on public.article_daily;
create policy "editors read daily" on public.article_daily for select to authenticated using (public.is_editor());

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
  where public.is_editor();
$$;

create or replace function public.reads_by_country(days int default 30)
returns table(country text, reads bigint, shares bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(e.country, 'Unknown'),
    count(*) filter (where e.kind = 'view'),
    count(*) filter (where e.kind = 'share')
  from public.article_events e
  where public.is_editor() and e.created_at > now() - make_interval(days => days)
  group by 1 order by 2 desc, 3 desc limit 15;
$$;

create or replace function public.article_breakdown(aid uuid)
returns json language sql stable security definer set search_path = public as $$
  select case when public.is_editor() then json_build_object(
    'countries', coalesce((select json_agg(x) from (
      select coalesce(country, 'Unknown') as country, count(*) filter (where kind = 'view') as reads, count(*) filter (where kind = 'share') as shares
      from public.article_events where article_id = aid group by 1 order by 2 desc, 3 desc limit 10) x), '[]'::json),
    'channels', coalesce((select json_agg(x) from (
      select channel, count(*) as n from public.article_events where article_id = aid and kind = 'share' group by 1 order by 2 desc) x), '[]'::json)
  ) else null end;
$$;

-- ───────── live co-editing: private realtime channels, one per article ─────────
create policy "article channel read" on realtime.messages for select to authenticated
  using (realtime.topic() like 'article:%' and public.can_edit_article(split_part(realtime.topic(), ':', 2)::uuid));
create policy "article channel write" on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'article:%' and public.can_edit_article(split_part(realtime.topic(), ':', 2)::uuid));
