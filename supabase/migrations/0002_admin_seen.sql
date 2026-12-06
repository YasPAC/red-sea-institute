-- Remembers when each staff member last opened Subscribers / Registrations, so the menu can show a "new" count.
create table public.admin_seen (
  user_id uuid not null references auth.users(id) on delete cascade,
  section text not null,
  seen_at timestamptz not null default now(),
  primary key (user_id, section)
);
alter table public.admin_seen enable row level security;
create policy "own seen" on public.admin_seen for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
