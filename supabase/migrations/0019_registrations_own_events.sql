-- Events remember who created them. Admin and Super Program Administrator see every registration; editors and Program Administrators only those for events they created.
alter table public.events add column if not exists created_by uuid default auth.uid() references auth.users(id) on delete set null;
drop policy if exists "people data all" on public.registrations;
create policy "registrations all" on public.registrations for all to authenticated using (public.has_role(array['admin','super_program_admin'])) with check (public.has_role(array['admin','super_program_admin']));
create policy "registrations own events" on public.registrations for select to authenticated using (public.has_role(array['editor','program_admin']) and exists (select 1 from public.events e where e.id = event_id and e.created_by = auth.uid()));
