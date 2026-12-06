-- Red Sea Institute: database schema, security rules and storage.
-- Run once in Supabase: SQL Editor > New query > paste > Run.


-- ───────── Staff accounts (people who can log in to /admin) ─────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'editor' check (role in ('admin','editor')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email,
          case when (select count(*) from public.profiles) = 0 then 'admin' else 'editor' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ───────── Experts / staff ─────────
create table public.experts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  title text,                       -- e.g. "Senior Fellow, Geopolitical Competition and Regional Order"
  role_group text,                  -- Senior Fellows | Program Directors | Nonresident Fellows | Visiting Fellows | Research Fellows
  photo_url text,
  bio_html text,
  expertise text[] not null default '{}',
  regions text[] not null default '{}',
  languages text[] not null default '{}',
  education text[] not null default '{}',
  media_contact_name text,
  media_contact_email text,
  linkedin_url text,
  x_url text,
  sort_order int not null default 100,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────── Publications / articles ─────────
create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text,
  type text not null default 'Commentary'
    check (type in ('Policy brief','Report','Working paper','Commentary','Explainer','Data','Podcast','Analysis')),
  section text,                     -- small label above the title, e.g. "Red Sea Briefing"
  programme text,                   -- research programme slug: geopolitical-competition | maritime-security | geoeconomics | climate-resilience
  topics text[] not null default '{}',
  regions text[] not null default '{}',
  body_html text not null default '',
  key_takeaways text[] not null default '{}',
  hero_image_url text,
  hero_caption text,
  pdf_url text,
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','scheduled','published')),
  published_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index articles_pub on public.articles (status, published_at desc);

create table public.article_authors (
  article_id uuid references public.articles(id) on delete cascade,
  expert_id uuid references public.experts(id) on delete cascade,
  position int not null default 0,
  primary key (article_id, expert_id)
);

-- ───────── Events ─────────
create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  type text not null default 'Conference',
  summary text,
  body_html text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text not null default 'Africa/Djibouti',
  location text,
  format text not null default 'In person' check (format in ('In person','Online','Hybrid')),
  image_url text,
  registration_open boolean not null default true,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_speakers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  expert_id uuid references public.experts(id) on delete set null,
  name text not null,
  title text,
  position int not null default 0
);

-- ───────── Take Five videos (hosted on Mux) ─────────
create table public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text,
  expert_id uuid references public.experts(id) on delete set null,
  mux_upload_id text,
  mux_asset_id text,
  mux_playback_id text,
  duration_seconds numeric,
  mux_status text not null default 'waiting',   -- waiting | preparing | ready | errored
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────── Form submissions ─────────
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null, organisation text,
  subject text, message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  first_name text not null, last_name text not null, email text not null,
  organisation text, attendance text not null default 'In person', questions text,
  created_at timestamptz not null default now()
);
create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

-- ───────── Row-level security ─────────
alter table public.profiles enable row level security;
alter table public.experts enable row level security;
alter table public.articles enable row level security;
alter table public.article_authors enable row level security;
alter table public.events enable row level security;
alter table public.event_speakers enable row level security;
alter table public.videos enable row level security;
alter table public.contact_messages enable row level security;
alter table public.registrations enable row level security;
alter table public.subscribers enable row level security;

-- staff manage everything
do $$ declare t text; begin
  foreach t in array array['experts','articles','article_authors','events','event_speakers','videos','contact_messages','registrations','subscribers'] loop
    execute format('create policy "staff all" on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

create policy "own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "admin manages profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- the public can read only published things
create policy "public experts" on public.experts for select to anon using (published);
create policy "public articles" on public.articles for select to anon
  using (status in ('published','scheduled') and published_at <= now());
create policy "public article_authors" on public.article_authors for select to anon
  using (exists (select 1 from public.articles a where a.id = article_id and a.status in ('published','scheduled') and a.published_at <= now()));
create policy "public events" on public.events for select to anon using (status = 'published');
create policy "public event_speakers" on public.event_speakers for select to anon
  using (exists (select 1 from public.events e where e.id = event_id and e.status='published'));
create policy "public videos" on public.videos for select to anon
  using (status = 'published' and mux_status = 'ready' and published_at <= now());
-- form tables: no public access at all. The website writes to them through the server (service key).

-- keep updated_at fresh
create or replace function public.touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger t_experts before update on public.experts for each row execute function public.touch();
create trigger t_articles before update on public.articles for each row execute function public.touch();
create trigger t_events before update on public.events for each row execute function public.touch();

-- ───────── Storage (images and PDFs) ─────────
insert into storage.buckets (id, name, public) values ('media','media', true)
  on conflict (id) do nothing;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
create policy "media staff write" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_staff());
create policy "media staff update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_staff());
create policy "media staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_staff());
