-- Plan, round 3.
-- 1. Placement test results: the learner's level per skill, kept so later tests show progress.
-- 2. Content drafts: when a plan needs content the app lacks, the AI writes a draft that waits
--    for an admin. Approved drafts become real (hidden or public) content, and once public they
--    are added to the plan that asked for them.

create table public.placement_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  vocab text not null check (vocab in ('A1', 'A2', 'B1', 'B2', 'C1')),
  grammar text not null check (grammar in ('A1', 'A2', 'B1', 'B2', 'C1')),
  listening text not null check (listening in ('A1', 'A2', 'B1', 'B2', 'C1')),
  -- null when the learner skipped the speaking part
  speaking text check (speaking in ('A1', 'A2', 'B1', 'B2', 'C1')),
  overall text not null check (overall in ('A1', 'A2', 'B1', 'B2', 'C1')),
  -- right/asked per skill and level, Miu's comment on the speaking part
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index placement_results_user_idx on public.placement_results (user_id, created_at desc);

alter table public.placement_results enable row level security;
create policy "users read own placement" on public.placement_results
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users add own placement" on public.placement_results
  for insert to authenticated with check (user_id = (select auth.uid()));

create table public.content_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  plan_id uuid references public.learning_plans (id) on delete set null,
  -- which of the plan's gaps this answers
  gap_index smallint not null check (gap_index between 0 and 9),
  gap text not null check (char_length(gap) between 1 and 200),
  kind text not null check (kind in ('deck', 'lesson', 'speak', 'dialogue')),
  level text not null check (level in ('Beginner', 'Intermediate', 'Advanced')),
  title text not null check (char_length(title) between 1 and 120),
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  -- deck, lesson or video slug, or scenario id, once approved
  content_ref text,
  reviewed_at timestamptz,
  -- when the approved content was added to the plan
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  unique (plan_id, gap_index)
);
create index content_drafts_user_idx on public.content_drafts (user_id);
create index content_drafts_status_idx on public.content_drafts (status, created_at desc);

alter table public.content_drafts enable row level security;
create policy "users read own drafts" on public.content_drafts
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
-- A learner can only file a fresh, pending draft.
create policy "users add own drafts" on public.content_drafts
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and content_ref is null and reviewed_at is null and scheduled_at is null);
-- The learner's only write after that: marking approved content as added to their plan.
create policy "users mark own drafts scheduled" on public.content_drafts
  for update to authenticated
  using (user_id = (select auth.uid()) and status = 'approved')
  with check (user_id = (select auth.uid()) and status = 'approved');
create policy "admins delete drafts" on public.content_drafts
  for delete to authenticated using ((select public.is_admin()));

revoke update on public.content_drafts from authenticated;
grant update (scheduled_at) on public.content_drafts to authenticated;

-- Approving or rejecting is an admin decision, so it goes through a checked function.
create or replace function public.review_content_draft(p_id uuid, p_status text, p_ref text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_status not in ('approved', 'rejected') then
    raise exception 'bad status' using errcode = '22023';
  end if;
  if p_status = 'approved' and (p_ref is null or char_length(p_ref) = 0) then
    raise exception 'approved drafts need content' using errcode = '22023';
  end if;
  update public.content_drafts
     set status = p_status,
         content_ref = case when p_status = 'approved' then p_ref else null end,
         reviewed_at = now()
   where id = p_id and status = 'pending';
  if not found then
    raise exception 'draft not pending' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.review_content_draft(uuid, text, text) from public, anon;
grant execute on function public.review_content_draft(uuid, text, text) to authenticated;
