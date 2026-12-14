-- Learning plans: the learner states a goal, the AI lays out what to study each day.
-- A plan has many tasks; each task points at real content (a deck, lesson, video or scenario)
-- and is ticked off automatically when that content is finished.

create table public.learning_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  goal text not null check (char_length(goal) between 3 and 500),
  -- minutes a day, study weekdays, number of weeks, focus areas, self-assessed level
  prefs jsonb not null default '{}',
  -- the AI's reading of the learner and the theme of each week
  analysis jsonb not null default '{}',
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now()
);
-- One plan at a time: starting a new one archives the old.
create unique index learning_plans_one_active on public.learning_plans (user_id) where status = 'active';
create index learning_plans_user_idx on public.learning_plans (user_id);

alter table public.learning_plans enable row level security;
create policy "users manage own plans" on public.learning_plans
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create table public.plan_tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.learning_plans (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day date not null,
  week smallint not null check (week between 1 and 8),
  position smallint not null default 0,
  kind text not null check (kind in ('review', 'weak', 'deck', 'lesson', 'video', 'speak')),
  -- deck slug, lesson slug, video slug or scenario id; null for review and weak words
  ref text,
  -- game mode for deck and weak-word tasks
  mode text,
  title text not null check (char_length(title) between 1 and 160),
  note text check (char_length(note) <= 200),
  minutes smallint not null check (minutes between 1 and 120),
  done_at timestamptz
);
create index plan_tasks_plan_day_idx on public.plan_tasks (plan_id, day, position);
create index plan_tasks_user_idx on public.plan_tasks (user_id);
create index plan_tasks_user_pending_idx on public.plan_tasks (user_id, kind, ref) where done_at is null;

alter table public.plan_tasks enable row level security;
create policy "users manage own plan tasks" on public.plan_tasks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
