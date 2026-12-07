create table if not exists public.article_guest_authors (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  name text not null, title text, url text, photo_url text,
  position int not null default 100, created_at timestamptz not null default now()
);
create index if not exists article_guest_authors_article on public.article_guest_authors (article_id);
alter table public.article_guest_authors enable row level security;
create policy "public guest authors" on public.article_guest_authors for select to anon, authenticated using (exists (select 1 from public.articles a where a.id = article_id and a.status in ('published','scheduled') and a.published_at <= now()));
create policy "writers guest authors" on public.article_guest_authors for all to authenticated using (public.can_edit_article(article_id)) with check (public.can_edit_article(article_id));
