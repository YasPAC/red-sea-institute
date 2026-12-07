-- Program Administrator and Super Program Administrator; editors lose registrations, subscribers and messages.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin','editor','contributor','program_admin','super_program_admin'));
create or replace function public.has_role(r text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = any(r));
$$;
drop policy if exists "editors all" on public.contact_messages;
create policy "admin all" on public.contact_messages for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "editors all" on public.registrations;
create policy "people data all" on public.registrations for all to authenticated using (public.has_role(array['admin','super_program_admin'])) with check (public.has_role(array['admin','super_program_admin']));
drop policy if exists "editors all" on public.subscribers;
create policy "people data all" on public.subscribers for all to authenticated using (public.has_role(array['admin','super_program_admin'])) with check (public.has_role(array['admin','super_program_admin']));
drop policy if exists "editors all" on public.experts;
create policy "content all" on public.experts for all to authenticated using (public.has_role(array['admin','editor','super_program_admin','program_admin'])) with check (public.has_role(array['admin','editor','super_program_admin','program_admin']));
drop policy if exists "editors all" on public.events;
create policy "content all" on public.events for all to authenticated using (public.has_role(array['admin','editor','super_program_admin','program_admin'])) with check (public.has_role(array['admin','editor','super_program_admin','program_admin']));
drop policy if exists "editors all" on public.event_speakers;
create policy "content all" on public.event_speakers for all to authenticated using (public.has_role(array['admin','editor','super_program_admin','program_admin'])) with check (public.has_role(array['admin','editor','super_program_admin','program_admin']));
drop policy if exists "editors all" on public.videos;
create policy "video all" on public.videos for all to authenticated using (public.has_role(array['admin','editor','super_program_admin'])) with check (public.has_role(array['admin','editor','super_program_admin']));
drop policy if exists "contributor insert" on public.articles;
create policy "contributor insert" on public.articles for insert to authenticated with check (public.is_staff() and not public.has_role(array['program_admin']) and created_by = auth.uid() and status = any (array['draft','in_review']) and featured = false);
drop policy if exists "doc insert" on public.documents;
create policy "doc insert" on public.documents for insert to authenticated with check (owner_id = auth.uid() and public.is_staff() and not public.has_role(array['program_admin']));
-- site_activity and period_review now check has_role(array['admin','editor','super_program_admin']) (see 0013 and 0015 for the bodies).
