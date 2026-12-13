-- Admin CMS: an admin role, admin write access to learning content, scenarios and
-- lessons as data, and an audit trail of every admin change.

-- 1. Role. Not in the column grants of profiles, so learners cannot promote themselves.
alter table public.profiles
  add column role text not null default 'learner' check (role in ('learner', 'admin'));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.role = 'admin' from public.profiles p where p.id = (select auth.uid())), false);
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 2. Decks get a library (topic) and an order.
alter table public.decks
  add column topic text not null default 'Chung',
  add column position integer not null default 0;

-- 3. Admins can manage every deck, word and video (learners keep their own-row policies).
create policy "admins manage decks" on public.decks
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage vocab" on public.vocabularies
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage videos" on public.videos
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- 4. Speaking scenarios, previously hard-coded.
create table public.scenarios (
  id text primary key check (id ~ '^[a-z0-9-]{2,48}$'),
  title text not null check (char_length(title) <= 80),
  emoji text not null default '💬',
  level text not null default 'Beginner' check (level in ('Beginner', 'Intermediate', 'Advanced')),
  role text not null check (char_length(role) <= 300),
  setting text not null check (char_length(setting) <= 500),
  mission text[] not null default '{}',
  opening_en text not null,
  opening_vi text not null,
  is_public boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.scenarios enable row level security;
create policy "published scenarios are readable" on public.scenarios
  for select to authenticated using (is_public or (select public.is_admin()));
create policy "admins manage scenarios" on public.scenarios
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- 5. Lessons: short grammar / skill lessons written in a small Markdown subset.
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{2,80}$'),
  title text not null check (char_length(title) <= 120),
  topic text not null default 'Ngữ pháp',
  level text not null default 'Beginner' check (level in ('Beginner', 'Intermediate', 'Advanced')),
  summary text,
  body text not null default '',
  is_public boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.lessons enable row level security;
create policy "published lessons are readable" on public.lessons
  for select to authenticated using (is_public or (select public.is_admin()));
create policy "admins manage lessons" on public.lessons
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- 6. Audit trail. Append-only: admins insert and read, nobody updates or deletes.
create table public.admin_audit (
  id bigint generated always as identity primary key,
  actor uuid default auth.uid() references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  summary text,
  created_at timestamptz not null default now()
);
create index admin_audit_created_idx on public.admin_audit (created_at desc);
alter table public.admin_audit enable row level security;
create policy "admins read audit" on public.admin_audit
  for select to authenticated using ((select public.is_admin()));
create policy "admins write audit" on public.admin_audit
  for insert to authenticated with check ((select public.is_admin()) and actor = (select auth.uid()));
