-- Events can be edited until one hour after they end. The admin can always edit.
create or replace function public.event_open(eid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.events e where e.id = eid and coalesce(e.ends_at, e.starts_at) + interval '1 hour' > now());
$$;
drop policy if exists "content all" on public.events;
create policy "content select" on public.events for select to authenticated using (public.has_role(array['admin','editor','super_program_admin','program_admin']));
create policy "content insert" on public.events for insert to authenticated with check (public.has_role(array['admin','editor','super_program_admin','program_admin']));
create policy "content update" on public.events for update to authenticated using (public.has_role(array['admin']) or (public.has_role(array['editor','super_program_admin','program_admin']) and public.event_open(id))) with check (public.has_role(array['admin','editor','super_program_admin','program_admin']));
create policy "content delete" on public.events for delete to authenticated using (public.has_role(array['admin']) or (public.has_role(array['editor','super_program_admin','program_admin']) and public.event_open(id)));
drop policy if exists "content all" on public.event_speakers;
create policy "content select" on public.event_speakers for select to authenticated using (public.has_role(array['admin','editor','super_program_admin','program_admin']));
create policy "content write" on public.event_speakers for all to authenticated using (public.has_role(array['admin']) or (public.has_role(array['editor','super_program_admin','program_admin']) and public.event_open(event_id))) with check (public.has_role(array['admin']) or (public.has_role(array['editor','super_program_admin','program_admin']) and public.event_open(event_id)));
