-- The admin can look up what each learner has studied. Study progress only: no chats, no voice notes,
-- nothing Miu remembers about the person, and nothing from free talk beyond the fact that it happened.

-- Everyone, the most recently active first.
create or replace function public.admin_learners()
returns table (
  user_id uuid, display_name text, email text, avatar_url text, created_at timestamptz, xp integer, streak_days integer,
  last_study_date date, last_active timestamptz, week_xp integer, words integer, mastered integer, has_plan boolean, is_staff boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  return query
    select p.id, p.display_name, u.email::text, p.avatar_url, p.created_at, p.xp, p.streak_days, p.last_study_date,
      a.last_active, coalesce(a.week_xp, 0)::integer, coalesce(w.words, 0)::integer, coalesce(w.mastered, 0)::integer,
      exists (select 1 from public.learning_plans l where l.user_id = p.id and l.status = 'active'),
      p.role = 'admin'
    from public.profiles p
    join auth.users u on u.id = p.id
    left join lateral (
      select max(l.created_at) as last_active, sum(l.xp_earned) filter (where l.created_at > now() - interval '7 days') as week_xp
      from public.activity_log l where l.user_id = p.id
    ) a on true
    left join lateral (
      select count(*) as words, count(*) filter (where v.status = 'mastered') as mastered
      from public.user_vocab_progress v where v.user_id = p.id
    ) w on true
    order by a.last_active desc nulls last, p.created_at desc
    limit 1000;
end;
$$;
revoke all on function public.admin_learners() from public, anon;
grant execute on function public.admin_learners() to authenticated;

-- One learner in detail; null when there is no such account.
create or replace function public.admin_learner(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  return (
    select jsonb_build_object(
      'profile', jsonb_build_object(
        'id', p.id, 'display_name', p.display_name, 'email', u.email, 'avatar_url', p.avatar_url, 'created_at', p.created_at,
        'xp', p.xp, 'streak_days', p.streak_days, 'best_streak', p.best_streak, 'last_study_date', p.last_study_date
      ),
      'words', (
        select jsonb_build_object(
          'total', count(*),
          'mastered', count(*) filter (where v.status = 'mastered'),
          'weak', count(*) filter (where v.lapses > 0 and v.recent_correct < 3),
          'due', count(*) filter (where v.next_review_at <= now())
        ) from public.user_vocab_progress v where v.user_id = p_user
      ),
      'days', coalesce((
        select jsonb_object_agg(d, n) from (
          select (l.created_at at time zone 'Asia/Ho_Chi_Minh')::date::text as d, sum(l.xp_earned)::integer as n
          from public.activity_log l
          where l.user_id = p_user and l.created_at >= ((now() at time zone 'Asia/Ho_Chi_Minh')::date - 27) at time zone 'Asia/Ho_Chi_Minh'
          group by 1
        ) x
      ), '{}'),
      'decks', coalesce((
        select jsonb_agg(to_jsonb(x) order by x.last_at desc nulls last) from (
          select d.id, d.title, d.emoji, d.level,
            (select count(*) from public.vocabularies t where t.deck_id = d.id)::integer as total,
            count(*)::integer as learned,
            count(*) filter (where v.status = 'mastered')::integer as mastered,
            max(v.last_reviewed_at) as last_at
          from public.user_vocab_progress v
          join public.vocabularies t on t.id = v.vocab_id
          join public.decks d on d.id = t.deck_id and d.created_by is null
          where v.user_id = p_user
          group by d.id
          order by max(v.last_reviewed_at) desc nulls last
          limit 60
        ) x
      ), '[]'),
      'weak_words', coalesce((
        select jsonb_agg(to_jsonb(x)) from (
          select t.word, t.meaning_vi, v.lapses
          from public.user_vocab_progress v join public.vocabularies t on t.id = v.vocab_id
          where v.user_id = p_user and v.lapses > 0 and v.recent_correct < 3
          order by v.lapses desc, v.last_wrong_at desc nulls last
          limit 20
        ) x
      ), '[]'),
      'lessons', coalesce((
        select jsonb_agg(to_jsonb(x)) from (
          select t.title, max(t.done_at) as done_at from public.plan_tasks t
          where t.user_id = p_user and t.kind = 'lesson' and t.done_at is not null
          group by t.title order by max(t.done_at) desc limit 30
        ) x
      ), '[]'),
      'videos', coalesce((
        select jsonb_agg(to_jsonb(x)) from (
          select d.title, w.watched_lines, jsonb_array_length(d.subtitles) as lines, w.best_dictation, w.completed_at, w.updated_at
          from public.video_progress w join public.videos d on d.id = w.video_id and d.created_by is null
          where w.user_id = p_user
          order by w.updated_at desc limit 30
        ) x
      ), '[]'),
      'speaking', coalesce((
        select jsonb_agg(to_jsonb(x)) from (
          select s.scenario_title as title, count(*)::integer as times, max(s.overall_score) as best, max(s.created_at) as last_at
          from public.ai_sessions s where s.user_id = p_user
          group by s.scenario_title order by max(s.created_at) desc limit 30
        ) x
      ), '[]'),
      'mistakes', coalesce((
        select jsonb_agg(to_jsonb(x)) from (
          select m.wrong, m.right_text, m.explain_vi, m.mastered, m.created_at
          from public.speaking_mistakes m
          left join public.ai_sessions s on s.id = m.session_id
          where m.user_id = p_user and coalesce(s.scenario_id, '') <> 'tu-do' and coalesce(m.scenario_title, '') <> 'Tám chuyện tự do'
          order by m.created_at desc limit 15
        ) x
      ), '[]'),
      'plan', (
        select jsonb_build_object(
          'goal', l.goal, 'start_date', l.start_date, 'end_date', l.end_date, 'weeks', l.prefs -> 'weeks', 'themes', l.analysis -> 'weeks',
          'done', (select count(*) from public.plan_tasks t where t.plan_id = l.id and t.done_at is not null),
          'total', (select count(*) from public.plan_tasks t where t.plan_id = l.id)
        ) from public.learning_plans l where l.user_id = p_user and l.status = 'active'
      ),
      'recent', coalesce((
        select jsonb_agg(to_jsonb(x)) from (
          select l.activity, l.score, l.xp_earned, l.created_at, l.ref_id,
            case
              when l.activity = 'ai_session' then (select s.title from public.scenarios s where s.id = l.ref_id)
              else coalesce(
                (select d.title from public.decks d where d.slug = l.ref_id and d.created_by is null),
                (select v.title from public.videos v where v.slug = l.ref_id and v.created_by is null)
              )
            end as title
          from public.activity_log l where l.user_id = p_user
          order by l.created_at desc limit 25
        ) x
      ), '[]')
    )
    from public.profiles p join auth.users u on u.id = p.id
    where p.id = p_user
  );
end;
$$;
revoke all on function public.admin_learner(uuid) from public, anon;
grant execute on function public.admin_learner(uuid) to authenticated;
