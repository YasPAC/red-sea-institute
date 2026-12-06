-- Shared working documents (like Google Docs): live co-editing, sharing with named people, comments, version history.

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Untitled Document',
  owner_id uuid not null references auth.users(id) on delete cascade,
  article_id uuid references public.articles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.document_members (
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  access text not null default 'edit' check (access in ('edit','view')),
  created_at timestamptz not null default now(),
  primary key (document_id, user_id)
);
create table public.document_states (
  document_id uuid primary key references public.documents(id) on delete cascade,
  state text not null,
  updated_at timestamptz not null default now()
);
create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  label text,
  html text not null,
  state text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index document_versions_doc on public.document_versions (document_id, created_at desc);
create table public.document_comments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  parent_id uuid references public.document_comments(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  quote text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index document_comments_doc on public.document_comments (document_id, created_at);

create or replace function public.can_view_doc(did uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.documents d where d.id = did and d.owner_id = auth.uid())
      or exists (select 1 from public.document_members m where m.document_id = did and m.user_id = auth.uid());
$$;
create or replace function public.can_edit_doc(did uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.documents d where d.id = did and d.owner_id = auth.uid())
      or exists (select 1 from public.document_members m where m.document_id = did and m.user_id = auth.uid() and m.access = 'edit');
$$;
create or replace function public.is_doc_owner(did uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.documents d where d.id = did and d.owner_id = auth.uid());
$$;

alter table public.documents enable row level security;
alter table public.document_members enable row level security;
alter table public.document_states enable row level security;
alter table public.document_versions enable row level security;
alter table public.document_comments enable row level security;

create policy "doc select" on public.documents for select to authenticated using (owner_id = auth.uid() or public.can_view_doc(id));
create policy "doc insert" on public.documents for insert to authenticated with check (owner_id = auth.uid() and public.is_staff());
create policy "doc update" on public.documents for update to authenticated using (owner_id = auth.uid() or public.can_edit_doc(id)) with check (true);
-- nobody can hand a document to someone else by editing its owner
revoke update on public.documents from authenticated;
grant update (title, article_id, updated_at) on public.documents to authenticated;
create policy "doc delete" on public.documents for delete to authenticated using (owner_id = auth.uid());

create policy "member select" on public.document_members for select to authenticated using (public.can_view_doc(document_id));
create policy "member insert" on public.document_members for insert to authenticated with check (public.is_doc_owner(document_id));
create policy "member update" on public.document_members for update to authenticated using (public.is_doc_owner(document_id)) with check (public.is_doc_owner(document_id));
create policy "member delete" on public.document_members for delete to authenticated using (public.is_doc_owner(document_id) or user_id = auth.uid());

create policy "state select" on public.document_states for select to authenticated using (public.can_view_doc(document_id));
create policy "state insert" on public.document_states for insert to authenticated with check (public.can_edit_doc(document_id));
create policy "state update" on public.document_states for update to authenticated using (public.can_edit_doc(document_id)) with check (public.can_edit_doc(document_id));

create policy "version select" on public.document_versions for select to authenticated using (public.can_view_doc(document_id));
create policy "version insert" on public.document_versions for insert to authenticated with check (public.can_edit_doc(document_id) and created_by = auth.uid());

create policy "comment select" on public.document_comments for select to authenticated using (public.can_view_doc(document_id));
create policy "comment insert" on public.document_comments for insert to authenticated with check (public.can_edit_doc(document_id) and author_id = auth.uid());
create policy "comment update" on public.document_comments for update to authenticated using (public.can_edit_doc(document_id)) with check (public.can_edit_doc(document_id));
create policy "comment delete" on public.document_comments for delete to authenticated using (author_id = auth.uid() or public.is_doc_owner(document_id));

create policy "doc channel read" on realtime.messages for select to authenticated
  using (realtime.topic() like 'doc:%' and public.can_view_doc(split_part(realtime.topic(), ':', 2)::uuid));
create policy "doc channel write" on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'doc:%' and public.can_edit_doc(split_part(realtime.topic(), ':', 2)::uuid));
