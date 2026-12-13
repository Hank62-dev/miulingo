-- One round trip for the home page: XP per day (last 7 days, Vietnam time) and vocab/notebook counts.
-- SECURITY INVOKER: row level security still applies, so it only ever sees the caller's rows.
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
    'due', (select count(*) from user_vocab_progress p where p.user_id = (select auth.uid()) and p.next_review_at <= now()),
    'learned', (select count(*) from user_vocab_progress p where p.user_id = (select auth.uid())),
    'saved', (select count(*) from notebook_words n where n.user_id = (select auth.uid()))
  );
$$;

revoke all on function public.home_summary() from public, anon;
grant execute on function public.home_summary() to authenticated;
