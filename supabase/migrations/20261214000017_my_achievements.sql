-- Personal progress instead of a leaderboard: this week against last week, and personal records.
-- Weeks start on Monday, Vietnam time. Runs as the caller, so RLS keeps it to their own rows.
create or replace function public.my_achievements()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with me as (select auth.uid() as uid),
  today as (select (now() at time zone 'Asia/Ho_Chi_Minh')::date as d),
  bounds as (
    select date_trunc('week', d)::date as this_mon, (date_trunc('week', d) - interval '7 days')::date as last_mon, d from today
  ),
  log as (
    select (a.created_at at time zone 'Asia/Ho_Chi_Minh')::date as day, a.activity, a.xp_earned
    from public.activity_log a, me where a.user_id = me.uid
  ),
  per_day as (select day, sum(xp_earned)::int as xp from log group by day),
  per_week as (select date_trunc('week', day)::date as wk, sum(xp_earned)::int as xp from log group by 1),
  week_stats as (
    select
      case when l.day >= b.this_mon then 'this' else 'last' end as wk,
      sum(l.xp_earned)::int as xp,
      count(*)::int as lessons,
      count(distinct l.day)::int as days,
      count(*) filter (where l.activity = 'ai_session')::int as talks,
      count(*) filter (where l.activity in ('video_watch', 'dictation'))::int as listens,
      count(*) filter (where l.activity in ('flashcard', 'speed_match', 'audio_sniper', 'context_cloze', 'mix'))::int as word_games
    from log l, bounds b
    where l.day >= b.last_mon
    group by 1
  )
  select jsonb_build_object(
    'this_week', coalesce((select to_jsonb(w) - 'wk' from week_stats w where wk = 'this'), '{}'::jsonb),
    'last_week', coalesce((select to_jsonb(w) - 'wk' from week_stats w where wk = 'last'), '{}'::jsonb),
    -- Daily XP for the 14 days from last Monday, oldest first.
    'days', (
      select jsonb_agg(coalesce(p.xp, 0) order by g.day)
      from bounds b, generate_series(b.last_mon, b.last_mon + 13, interval '1 day') as g(day)
      left join per_day p on p.day = g.day::date
    ),
    'today_index', (select (d - last_mon) from bounds),
    'best_day', (select jsonb_build_object('xp', xp, 'day', day) from per_day order by xp desc, day desc limit 1),
    'best_week', (select jsonb_build_object('xp', xp, 'week', wk) from per_week order by xp desc, wk desc limit 1),
    'study_days', (select count(*) from per_day),
    'lessons', (select count(*) from log),
    'talks', (select count(*) from log where activity = 'ai_session'),
    'videos_done', (select count(*) from public.video_progress v, me where v.user_id = me.uid and v.completed_at is not null),
    'words_mastered', (select count(*) from public.user_vocab_progress u, me where u.user_id = me.uid and u.status = 'mastered'),
    'words_seen', (select count(*) from public.user_vocab_progress u, me where u.user_id = me.uid)
  );
$$;

revoke execute on function public.my_achievements() from public, anon;
grant execute on function public.my_achievements() to authenticated;
