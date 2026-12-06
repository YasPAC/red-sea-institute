-- A contributor must be able to read the article they have just created (INSERT ... RETURNING),
-- so ownership is checked directly on the row as well as through can_edit_article().
drop policy if exists "contributor read own" on public.articles;
create policy "contributor read own" on public.articles for select to authenticated
  using (created_by = auth.uid() or public.can_edit_article(id));
drop policy if exists "contributor update" on public.articles;
create policy "contributor update" on public.articles for update to authenticated
  using ((created_by = auth.uid() or public.can_edit_article(id)) and status in ('draft','changes_requested'))
  with check (status in ('draft','in_review','changes_requested') and featured = false);
