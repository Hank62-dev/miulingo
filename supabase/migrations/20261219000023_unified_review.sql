-- One review for everything: words saved in the notebook and speaking mistakes get their own
-- spaced-repetition schedule, next to the words learned in games.

-- 1. Notebook words ---------------------------------------------------------
alter table public.notebook_words
  add column if not exists repetition integer not null default 0,
  add column if not exists interval_days integer not null default 0,
  add column if not exists ease_factor real not null default 2.5,
  -- A word just saved is still fresh: it comes up for the first time some hours later.
  add column if not exists next_review_at timestamptz not null default (now() + interval '8 hours');
create index if not exists notebook_words_due_idx on public.notebook_words (user_id, next_review_at);

-- 2. Speaking mistakes ------------------------------------------------------
alter table public.speaking_mistakes
  add column if not exists next_review_at timestamptz not null default (now() + interval '8 hours');
create index if not exists speaking_mistakes_due_idx on public.speaking_mistakes (user_id, next_review_at) where not mastered;

-- What is already saved is spread over the coming days, so nobody meets a mountain of reviews.
update public.notebook_words n
set next_review_at = now() + ((o.rn - 1) / 8) * interval '1 day'
from (select id, row_number() over (partition by user_id order by created_at desc) as rn from public.notebook_words) o
where o.id = n.id;
update public.speaking_mistakes m
set next_review_at = now() + ((o.rn - 1) / 5) * interval '1 day'
from (select id, row_number() over (partition by user_id order by created_at desc) as rn from public.speaking_mistakes where not mastered) o
where o.id = m.id;

-- 3. The home page counts all three kinds -----------------------------------
create or replace function public.home_summary()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'week', coalesce((
      select jsonb_object_agg(d, xp)
      from (
        select (a.created_at at time zone 'Asia/Ho_Chi_Minh')::date::text as d, sum(a.xp_earned)::int as xp
        from activity_log a
        where a.user_id = (select auth.uid())
          and a.created_at >= ((now() at time zone 'Asia/Ho_Chi_Minh')::date - 6) at time zone 'Asia/Ho_Chi_Minh'
        group by 1
      ) w
    ), '{}'::jsonb),
    'due',
      (select count(*) from user_vocab_progress p where p.user_id = (select auth.uid()) and p.next_review_at <= now())
      + (select count(*) from notebook_words n where n.user_id = (select auth.uid()) and n.meaning_vi is not null and n.next_review_at <= now())
      + (select count(*) from speaking_mistakes m where m.user_id = (select auth.uid()) and not m.mastered and m.next_review_at <= now()),
    'learned', (select count(*) from user_vocab_progress p where p.user_id = (select auth.uid())),
    'saved', (select count(*) from notebook_words n where n.user_id = (select auth.uid()))
  );
$$;

-- 4. A new activity: repeating lines aloud after a video ---------------------
create or replace function public.record_activity(
  p_activity text,
  p_score integer default 0,
  p_total integer default 0,
  p_ref_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_profile public.profiles%rowtype;
  v_xp integer := 0;
  v_coins integer := 0;
  v_ratio numeric;
  v_last timestamptz;
  v_min_gap interval;
  v_today_xp integer;
  v_daily_cap constant integer := 600;
  v_old_level integer;
  v_new_streak integer;
  v_streak_up boolean := false;
  v_freeze_used boolean := false;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  p_score := greatest(coalesce(p_score, 0), 0);
  p_total := greatest(coalesce(p_total, 0), 0);
  if p_total > 0 then
    p_score := least(p_score, p_total);
    v_ratio := p_score::numeric / p_total;
  else
    v_ratio := 0;
  end if;

  -- Reward table. Games pay by accuracy; reviews by amount done.
  case p_activity
    when 'flashcard' then
      v_xp := least(p_score * 2, 40);           v_min_gap := interval '20 seconds';
    when 'speed_match', 'audio_sniper', 'context_cloze' then
      if p_total < 4 then raise exception 'invalid game result'; end if;
      v_xp := round(10 + 20 * v_ratio) + case when v_ratio = 1 then 5 else 0 end;
      v_min_gap := interval '15 seconds';
    when 'mix' then
      -- All five games in one longer session: pays a little more than a single game.
      if p_total < 8 then raise exception 'invalid game result'; end if;
      v_xp := round(15 + 25 * v_ratio) + case when v_ratio = 1 then 5 else 0 end;
      v_min_gap := interval '45 seconds';
    when 'video_watch' then
      v_xp := 10;                                v_min_gap := interval '60 seconds';
    when 'dictation' then
      if p_total < 1 then raise exception 'invalid dictation result'; end if;
      v_xp := least(round(30 * v_ratio)::integer + 5, 35); v_min_gap := interval '20 seconds';
    when 'shadowing' then
      -- Repeating lines aloud after a video: pays like dictation.
      if p_total < 1 then raise exception 'invalid shadowing result'; end if;
      v_xp := least(round(30 * v_ratio)::integer + 5, 35); v_min_gap := interval '20 seconds';
    when 'ai_session' then
      v_xp := least(15 + p_score / 5, 35);       v_min_gap := interval '30 seconds';
    else
      raise exception 'unknown activity %', p_activity;
  end case;

  -- Anti-spam: the same activity can't complete again within its minimum duration.
  select max(created_at) into v_last
  from public.activity_log
  where user_id = v_uid and activity = p_activity;
  if v_last is not null and now() - v_last < v_min_gap then
    v_xp := 0;
  end if;

  -- Daily cap keeps the leaderboard honest.
  select coalesce(sum(xp_earned), 0) into v_today_xp
  from public.activity_log
  where user_id = v_uid and (created_at at time zone 'Asia/Ho_Chi_Minh')::date = v_today;
  v_xp := greatest(least(v_xp, v_daily_cap - v_today_xp), 0);
  v_coins := v_xp / 3;

  select * into v_profile from public.profiles where id = v_uid for update;
  v_old_level := public.level_for_xp(v_profile.xp);

  -- Streak: any activity today counts.
  if v_profile.last_study_date = v_today then
    v_new_streak := v_profile.streak_days;
  elsif v_profile.last_study_date = v_today - 1 then
    v_new_streak := v_profile.streak_days + 1; v_streak_up := true;
  elsif v_profile.last_study_date = v_today - 2 and v_profile.streak_freezes > 0 then
    -- One missed day is covered by a rest day: the streak carries on.
    v_new_streak := v_profile.streak_days + 1; v_streak_up := true; v_freeze_used := true;
  else
    v_new_streak := 1; v_streak_up := true;
  end if;

  update public.profiles set
    xp = xp + v_xp,
    coins = coins + v_coins,
    streak_days = v_new_streak,
    best_streak = greatest(best_streak, v_new_streak),
    streak_freezes = streak_freezes - case when v_freeze_used then 1 else 0 end,
    last_study_date = v_today
  where id = v_uid
  returning * into v_profile;

  insert into public.activity_log (user_id, activity, ref_id, score, xp_earned, coins_earned)
  values (v_uid, p_activity, p_ref_id, p_score, v_xp, v_coins);

  return jsonb_build_object(
    'xp_earned', v_xp,
    'coins_earned', v_coins,
    'xp', v_profile.xp,
    'coins', v_profile.coins,
    'streak_days', v_profile.streak_days,
    'streak_increased', v_streak_up,
    'level', public.level_for_xp(v_profile.xp),
    'leveled_up', public.level_for_xp(v_profile.xp) > v_old_level,
    'today_xp', v_today_xp + v_xp,
    'freeze_used', v_freeze_used,
    'streak_freezes', v_profile.streak_freezes
  );
end;
$$;
