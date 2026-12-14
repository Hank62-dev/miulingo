-- Rest days ("ngày nghỉ phép"): a missed day no longer breaks the streak while one is saved.
-- Everyone starts with one; more cost coins, and at most two can be kept.
alter table public.profiles add column if not exists streak_freezes integer not null default 1
  check (streak_freezes between 0 and 2);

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


-- Buy one rest day for 60 coins (at most two kept).
create or replace function public.buy_streak_freeze()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into v_profile from public.profiles where id = v_uid for update;
  if v_profile.streak_freezes >= 2 then raise exception 'freezes full'; end if;
  if v_profile.coins < 60 then raise exception 'not enough coins'; end if;
  update public.profiles set coins = coins - 60, streak_freezes = streak_freezes + 1
  where id = v_uid returning * into v_profile;
  return jsonb_build_object('coins', v_profile.coins, 'streak_freezes', v_profile.streak_freezes);
end;
$$;

revoke execute on function public.buy_streak_freeze() from public, anon;
grant execute on function public.buy_streak_freeze() to authenticated;
