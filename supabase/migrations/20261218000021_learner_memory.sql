-- What Miu remembers about a learner from free talk: short notes the learner can read, add to, delete or switch off.
-- No row yet means switched on with nothing remembered.
create table public.learner_memory (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  enabled boolean not null default true,
  notes jsonb not null default '[]' check (jsonb_typeof(notes) = 'array' and pg_column_size(notes) < 40000),
  updated_at timestamptz not null default now()
);
alter table public.learner_memory enable row level security;
create policy "users manage own memory" on public.learner_memory
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "activated accounts only" on public.learner_memory as restrictive
  for all to authenticated using (not (select public.needs_activation())) with check (not (select public.needs_activation()));
revoke all on public.learner_memory from anon;
grant select, insert, update, delete on public.learner_memory to authenticated;
