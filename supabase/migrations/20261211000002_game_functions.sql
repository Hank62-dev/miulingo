-- PinkLingo — server-side game logic.
-- Every change to XP, coins, streak and AI quota goes through these functions,
-- which compute rewards on the server so a client can only report what it did.

create or replace function public.level_for_xp(p_xp integer)
returns integer
language sql immutable
set search_path = ''
as $$
  select floor((1 + sqrt(1 + 0.08 * greatest(p_xp, 0))) / 2)::integer;
$$;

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
  else
    v_new_streak := 1; v_streak_up := true;
  end if;

  update public.profiles set
    xp = xp + v_xp,
    coins = coins + v_coins,
    streak_days = v_new_streak,
    best_streak = greatest(best_streak, v_new_streak),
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
    'today_xp', v_today_xp + v_xp
  );
end;
$$;

create or replace function public.buy_item(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.shop_items%rowtype;
  v_profile public.profiles%rowtype;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into v_item from public.shop_items where id = p_item_id;
  if not found then raise exception 'item not found'; end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if p_item_id = any (v_profile.owned_items) then raise exception 'already owned'; end if;
  if v_profile.coins < v_item.price then raise exception 'not enough coins'; end if;

  update public.profiles
  set coins = coins - v_item.price,
      owned_items = array_append(owned_items, p_item_id)
  where id = v_uid
  returning * into v_profile;

  return jsonb_build_object('coins', v_profile.coins, 'owned_items', to_jsonb(v_profile.owned_items));
end;
$$;

create or replace function public.equip_item(p_slot text, p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_category text;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if p_slot not in ('accessory', 'skin') then raise exception 'invalid slot'; end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if p_item_id not in ('none', 'default') then
    select category into v_category from public.shop_items where id = p_item_id;
    if v_category is distinct from p_slot then raise exception 'item does not fit slot'; end if;
    if not (p_item_id = any (v_profile.owned_items)) then raise exception 'item not owned'; end if;
  end if;

  update public.profiles
  set mascot_config = jsonb_set(mascot_config, array[p_slot], to_jsonb(p_item_id))
  where id = v_uid
  returning * into v_profile;

  return v_profile.mascot_config;
end;
$$;

-- Counts one AI call against today's quota; returns calls left, or raises when used up.
create or replace function public.consume_ai_quota(p_daily_limit integer default 60)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_calls integer;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  p_daily_limit := least(greatest(p_daily_limit, 1), 500);

  insert into public.ai_usage (user_id, usage_date, calls)
  values (v_uid, v_today, 1)
  on conflict (user_id, usage_date) do update set calls = public.ai_usage.calls + 1
  returning calls into v_calls;

  if v_calls > p_daily_limit then
    -- Raising rolls back the increment above.
    raise exception 'daily ai quota exceeded' using errcode = 'P0429';
  end if;
  return p_daily_limit - v_calls;
end;
$$;

-- Weekly leaderboard (XP earned in the last 7 days).
create or replace function public.weekly_leaderboard(p_limit integer default 20)
returns table (user_id uuid, display_name text, avatar_url text, mascot_config jsonb, weekly_xp bigint, level integer)
language sql stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.avatar_url, p.mascot_config, coalesce(sum(a.xp_earned), 0) as weekly_xp, public.level_for_xp(p.xp)
  from public.profiles p
  join public.activity_log a on a.user_id = p.id and a.created_at > now() - interval '7 days'
  group by p.id
  order by weekly_xp desc
  limit least(greatest(p_limit, 1), 100);
$$;

revoke execute on function public.record_activity(text, integer, integer, text) from public, anon;
revoke execute on function public.buy_item(text) from public, anon;
revoke execute on function public.equip_item(text, text) from public, anon;
revoke execute on function public.consume_ai_quota(integer) from public, anon;
revoke execute on function public.weekly_leaderboard(integer) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.record_activity(text, integer, integer, text) to authenticated;
grant execute on function public.buy_item(text) to authenticated;
grant execute on function public.equip_item(text, text) to authenticated;
grant execute on function public.consume_ai_quota(integer) to authenticated;
grant execute on function public.weekly_leaderboard(integer) to authenticated;
