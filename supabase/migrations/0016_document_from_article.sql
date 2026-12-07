alter table public.documents add column if not exists from_article_id uuid references public.articles(id) on delete set null;
create index if not exists documents_from_article on public.documents (from_article_id);
