-- One ongoing conversation with Miu per learner and scenario: messages, voice messages (text and shape only,
-- never the recording) and calls.
create table public.speak_threads (
  user_id uuid not null references public.profiles (id) on delete cascade,
  scenario_id text not null,
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array' and pg_column_size(items) < 1000000),
  mission_done integer[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, scenario_id)
);
alter table public.speak_threads enable row level security;
create policy "users manage own speak threads" on public.speak_threads
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "activated accounts only" on public.speak_threads as restrictive
  for all to authenticated using (not (select public.needs_activation())) with check (not (select public.needs_activation()));
revoke all on public.speak_threads from anon;
grant select, insert, update, delete on public.speak_threads to authenticated;
