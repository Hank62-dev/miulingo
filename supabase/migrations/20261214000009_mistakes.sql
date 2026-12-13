-- Learning from mistakes: words missed in games come back for review, and
-- corrections from AI speaking are kept in a notebook to practise again.

-- 1. Word mistakes ----------------------------------------------------------
alter table public.user_vocab_progress
  add column if not exists lapses integer not null default 0,
  add column if not exists recent_correct integer not null default 0,
  add column if not exists last_wrong_at timestamptz;

-- Weak words: missed before and not yet answered right 3 times in a row.
create index if not exists user_vocab_progress_weak_idx on public.user_vocab_progress (user_id, lapses desc)
  where lapses > 0;

-- Records game answers. A miss makes the word due for review now (and counts it
-- as weak); a correct answer only counts towards leaving the weak list.
create or replace function public.record_answers(p_answers jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_vocab uuid;
  v_wrong integer := 0;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) > 60 then raise exception 'invalid answers'; end if;

  for v_item in select * from jsonb_array_elements(p_answers) loop
    v_vocab := (v_item ->> 'id')::uuid;
    continue when not exists (select 1 from public.vocabularies where id = v_vocab);

    if (v_item ->> 'ok')::boolean then
      update public.user_vocab_progress
      set recent_correct = recent_correct + 1
      where user_id = v_uid and vocab_id = v_vocab;
    else
      v_wrong := v_wrong + 1;
      insert into public.user_vocab_progress (user_id, vocab_id, status, next_review_at, lapses, recent_correct, last_wrong_at)
      values (v_uid, v_vocab, 'learning', now(), 1, 0, now())
      on conflict (user_id, vocab_id) do update
      set lapses = public.user_vocab_progress.lapses + 1,
          recent_correct = 0,
          last_wrong_at = now(),
          status = 'learning',
          next_review_at = least(public.user_vocab_progress.next_review_at, now());
    end if;
  end loop;
  return v_wrong;
end;
$$;

revoke execute on function public.record_answers(jsonb) from public, anon;
grant execute on function public.record_answers(jsonb) to authenticated;

-- 2. Speaking mistakes ------------------------------------------------------
create table if not exists public.speaking_mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid references public.ai_sessions (id) on delete set null,
  scenario_title text,
  said text,
  wrong text not null check (char_length(wrong) between 1 and 300),
  right_text text not null check (char_length(right_text) between 1 and 300),
  explain_vi text,
  practised integer not null default 0,
  mastered boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, wrong, right_text)
);
create index if not exists speaking_mistakes_user_idx on public.speaking_mistakes (user_id, mastered, created_at desc);
alter table public.speaking_mistakes enable row level security;
create policy "users manage own speaking mistakes" on public.speaking_mistakes
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Keep what past sessions already corrected.
insert into public.speaking_mistakes (user_id, session_id, scenario_title, said, wrong, right_text, explain_vi, created_at)
select s.user_id, s.id, s.scenario_title, left(m ->> 'en', 800), left(c ->> 'wrong', 300), left(c ->> 'right', 300), left(c ->> 'explain_vi', 500), s.created_at
from public.ai_sessions s
cross join lateral jsonb_array_elements(s.messages) as m
cross join lateral jsonb_array_elements(coalesce(m -> 'feedback' -> 'corrections', '[]')) as c
where m ->> 'role' = 'user'
  and coalesce(c ->> 'wrong', '') <> '' and coalesce(c ->> 'right', '') <> ''
  and c ->> 'wrong' <> c ->> 'right'
on conflict (user_id, wrong, right_text) do nothing;
