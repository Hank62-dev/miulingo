-- Security watch: counts each account's calls to the app's API, notices floods, and locks the account
-- for longer each time it happens again (15 minutes, 24 hours, then until an admin opens it).
-- Everything lives in the private schema and is reached through functions only. Admins are never locked.
-- Calls, events and the IP addresses in them are deleted after 30 days.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- One row per account, minute and route, so a flood cannot fill the table.
create table private.api_hits (
  user_id uuid not null references public.profiles (id) on delete cascade,
  minute timestamptz not null,
  route text not null,
  hits integer not null default 0,
  blocked integer not null default 0,
  ip text not null default '',
  primary key (user_id, minute, route)
);
create index api_hits_minute_idx on private.api_hits (minute);

create table private.security_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('burst', 'quota', 'activation_guess', 'admin_guess')),
  level smallint not null default 0 check (level between 0 and 3), -- burst only: 1 = 15 min, 2 = 24 h, 3 = until opened
  hits integer not null default 1,
  ip text not null default '',
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  seen boolean not null default false,
  forgiven boolean not null default false -- an admin opened the account: no longer counts as a strike
);
create index security_events_user_idx on private.security_events (user_id, kind, created_at desc);
create index security_events_created_idx on private.security_events (created_at desc);

create table private.account_locks (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  until timestamptz, -- null: until an admin opens it
  auto boolean not null,
  created_at timestamptz not null default now()
);

create table private.security_settings (
  id smallint primary key default 1 check (id = 1),
  discord_webhook text check (discord_webhook ~ '^https://(discord|discordapp)\.com/api/webhooks/[0-9]+/[A-Za-z0-9_-]+$')
);
insert into private.security_settings (id) values (1);

-- Extra guard on top of the closed schema: no policies, so no direct access.
alter table private.api_hits enable row level security;
alter table private.security_events enable row level security;
alter table private.account_locks enable row level security;
alter table private.security_settings enable row level security;

/* ───────── Alerts ───────── */

-- Sends one line to the admin's Discord channel, after the transaction commits. Never fails the caller.
create or replace function private.notify_discord(p_text text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  hook text := (select s.discord_webhook from private.security_settings s where s.id = 1);
begin
  if hook is null then return; end if;
  perform net.http_post(
    url := hook,
    body := jsonb_build_object('username', 'MiuLingo', 'content', left(p_text, 1500), 'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb))
  );
exception when others then
  raise warning 'discord alert failed: %', sqlerrm;
end;
$$;
revoke all on function private.notify_discord(text) from public, anon, authenticated;

-- Records an event. Repeats of the same kind within a day add to the open one instead of piling up;
-- each automatic lock is its own event, because they are counted as strikes.
create or replace function private.log_security_event(p_user uuid, p_kind text, p_level smallint, p_hits integer, p_ip text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  ev private.security_events%rowtype;
  who text;
  fresh boolean := false;
begin
  if p_level = 0 then
    update private.security_events e
      set hits = case when p_kind = 'burst' then greatest(e.hits, p_hits) else e.hits + p_hits end,
          last_at = now(), ip = coalesce(nullif(p_ip, ''), e.ip)
    where e.id = (
      select x.id from private.security_events x
      where x.user_id = p_user and x.kind = p_kind and x.level = 0 and x.created_at > now() - interval '24 hours'
      order by x.created_at desc limit 1
    )
    returning * into ev;
  end if;
  if ev.id is null then
    insert into private.security_events (user_id, kind, level, hits, ip)
    values (p_user, p_kind, p_level, p_hits, coalesce(p_ip, ''))
    returning * into ev;
    fresh := true;
  end if;
  -- Running out of AI turns is normal; only keeping at it is worth a message.
  if (p_kind = 'quota' and ev.hits = 10) or (p_kind <> 'quota' and fresh) then
    select coalesce(p.display_name, 'Chưa đặt tên') into who from public.profiles p where p.id = p_user;
    perform private.notify_discord(
      '⚠️ ' || who || ': ' || case p_kind
        when 'burst' then 'gửi ' || p_hits || ' yêu cầu trong một phút. ' || case p_level
          when 1 then 'Đã khóa 15 phút.' when 2 then 'Tái phạm, đã khóa 24 giờ.'
          when 3 then 'Tái phạm lần 3, đã khóa tới khi bạn mở lại.' else 'Tài khoản quản trị nên không bị khóa.' end
        when 'quota' then 'đã hết lượt AI hôm nay nhưng vẫn thử tiếp 10 lần.'
        when 'activation_guess' then 'nhập sai mã kích hoạt 5 lần.'
        else 'nhập sai mật khẩu quản trị 5 lần. Nếu không phải bạn, hãy đổi mật khẩu tài khoản ngay.' end
      || E'\nhttps://miulingo.vercel.app/admin/security'
    );
  end if;
end;
$$;
revoke all on function private.log_security_event(uuid, text, smallint, integer, text) from public, anon, authenticated;

/* ───────── The lock ───────── */

create or replace function public.is_account_locked()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.account_locks l
    where l.user_id = (select auth.uid()) and (l.until is null or l.until > now())
  ) and not public.has_admin_role();
$$;
revoke all on function public.is_account_locked() from public, anon;
grant execute on function public.is_account_locked() to authenticated;

-- For the page a locked account sees: null when open, else {"until": time or null}.
create or replace function public.my_account_lock()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('until', l.until)
  from private.account_locks l
  where l.user_id = (select auth.uid()) and (l.until is null or l.until > now()) and not public.has_admin_role();
$$;
revoke all on function public.my_account_lock() from public, anon;
grant execute on function public.my_account_lock() to authenticated;

-- The real gate, next to the activation one: a locked account reads and writes nothing, even when it
-- calls the database directly. New tables need both policies.
do $$
declare t text;
begin
  foreach t in array array[
    'activity_log', 'ai_sessions', 'ai_usage', 'content_drafts', 'decks', 'learner_memory', 'learning_plans', 'lessons',
    'notebook_words', 'placement_results', 'plan_tasks', 'scenarios', 'shop_items', 'speak_threads', 'speaking_mistakes',
    'user_vocab_progress', 'video_progress', 'videos', 'vocabularies'
  ] loop
    execute format(
      'create policy "unlocked accounts only" on public.%I as restrictive for all to authenticated using (not (select public.is_account_locked())) with check (not (select public.is_account_locked()))',
      t
    );
  end loop;
end $$;
create policy "unlocked accounts only" on public.profiles as restrictive for select to authenticated
  using (id = (select auth.uid()) or not (select public.is_account_locked()));

-- The game functions bypass policies; the same triggers that stop accounts without a code stop locked ones.
create or replace function private.require_activation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.needs_activation() then raise exception 'activation_required' using errcode = '42501'; end if;
  if public.is_account_locked() then raise exception 'account_locked' using errcode = '42501'; end if;
  return new;
end;
$$;

/* ───────── Watching ───────── */

-- Called by the API routes for every signed-in request. Returns null to go on, or {"until": ...} when locked.
create or replace function public.note_api_hit(p_route text, p_ip text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  flood constant integer := 60; -- calls in one minute; a fast learner stays far below this
  uid uuid := (select auth.uid());
  this_minute timestamptz := date_trunc('minute', now());
  v_route text := case when p_route in ('speak', 'live', 'review', 'dictionary') then p_route else 'other' end;
  addr text := '';
  lock_row private.account_locks%rowtype;
  total integer;
  strike smallint;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  begin
    addr := coalesce(host(p_ip::inet), '');
  exception when others then
    addr := '';
  end;

  if public.is_account_locked() then
    insert into private.api_hits as h (user_id, minute, route, blocked, ip) values (uid, this_minute, v_route, 1, addr)
    on conflict (user_id, minute, route) do update set blocked = h.blocked + 1, ip = excluded.ip;
    return public.my_account_lock();
  end if;

  insert into private.api_hits as h (user_id, minute, route, hits, ip) values (uid, this_minute, v_route, 1, addr)
  on conflict (user_id, minute, route) do update set hits = h.hits + 1, ip = excluded.ip;
  select sum(h.hits) into total from private.api_hits h where h.user_id = uid and h.minute = this_minute;
  if total <= flood then return null; end if;

  if public.has_admin_role() then
    perform private.log_security_event(uid, 'burst', 0::smallint, total, addr);
    return null;
  end if;

  -- One strike per flood, even when several of its requests get here together.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 24));
  select * into lock_row from private.account_locks l where l.user_id = uid;
  if lock_row.user_id is null or lock_row.until <= now() then
    select least(count(*) + 1, 3) into strike from private.security_events e
    where e.user_id = uid and e.kind = 'burst' and e.level > 0 and not e.forgiven and e.created_at > now() - interval '7 days';
    insert into private.account_locks (user_id, until, auto)
    values (uid, case strike when 1 then now() + interval '15 minutes' when 2 then now() + interval '24 hours' end, true)
    on conflict (user_id) do update set until = excluded.until, auto = true, created_at = now();
    perform private.log_security_event(uid, 'burst', strike, total, addr);
  end if;
  return (select jsonb_build_object('until', l.until) from private.account_locks l where l.user_id = uid);
end;
$$;
revoke all on function public.note_api_hit(text, text) from public, anon;
grant execute on function public.note_api_hit(text, text) to authenticated;

-- Called when a request was refused because the day's AI turns are used up.
create or replace function public.note_quota_hit()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  perform private.log_security_event((select auth.uid()), 'quota', 0::smallint, 1, '');
end;
$$;
revoke all on function public.note_quota_hit() from public, anon;
grant execute on function public.note_quota_hit() to authenticated;

-- Five wrong codes or passcodes: both functions already refuse more tries, this makes it known.
create or replace function private.watch_activation_guess()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.log_security_event(new.user_id, 'activation_guess', 0::smallint, 5, '');
  return null;
end;
$$;
revoke all on function private.watch_activation_guess() from public, anon, authenticated;
create trigger watch_activation_guess after update of fails on private.activation_codes
  for each row when (new.fails >= 5 and old.fails < 5) execute function private.watch_activation_guess();

create or replace function private.watch_admin_guess()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from private.admin_unlock_attempts a where a.user_id = new.user_id and not a.ok and a.at > now() - interval '15 minutes') = 5 then
    perform private.log_security_event(new.user_id, 'admin_guess', 0::smallint, 5, '');
  end if;
  return null;
end;
$$;
revoke all on function private.watch_admin_guess() from public, anon, authenticated;
create trigger watch_admin_guess after insert on private.admin_unlock_attempts
  for each row when (not new.ok) execute function private.watch_admin_guess();

/* ───────── Admin ───────── */

create or replace function public.admin_security()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  return jsonb_build_object(
    'hours', (
      select jsonb_agg(jsonb_build_object('at', g.h, 'hits', coalesce(s.hits, 0), 'blocked', coalesce(s.blocked, 0)) order by g.h)
      from generate_series(date_trunc('hour', now()) - interval '23 hours', date_trunc('hour', now()), interval '1 hour') g(h)
      left join (
        select date_trunc('hour', a.minute) as h, sum(a.hits) as hits, sum(a.blocked) as blocked
        from private.api_hits a where a.minute >= date_trunc('hour', now()) - interval '23 hours' group by 1
      ) s on s.h = g.h
    ),
    'accounts', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.hits desc) from (
        select m.user_id, p.display_name, u.email::text as email, p.role = 'admin' as admin,
          sum(m.n)::integer as hits, sum(m.b)::integer as blocked, max(m.n)::integer as peak
        from (
          select a.user_id, a.minute, sum(a.hits) as n, sum(a.blocked) as b
          from private.api_hits a where a.minute >= date_trunc('hour', now()) - interval '23 hours' group by a.user_id, a.minute
        ) m
        join public.profiles p on p.id = m.user_id
        join auth.users u on u.id = m.user_id
        group by m.user_id, p.display_name, u.email, p.role
        order by sum(m.n) + sum(m.b) desc limit 10
      ) x
    ), '[]'),
    'ips', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.hits desc) from (
        select a.ip, sum(a.hits + a.blocked)::integer as hits, count(distinct a.user_id)::integer as accounts
        from private.api_hits a where a.minute >= date_trunc('hour', now()) - interval '23 hours' and a.ip <> ''
        group by a.ip order by 2 desc limit 10
      ) x
    ), '[]'),
    'locks', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
        select l.user_id, p.display_name, u.email::text as email, l.until, l.auto, l.created_at
        from private.account_locks l
        join public.profiles p on p.id = l.user_id
        join auth.users u on u.id = l.user_id
        where (l.until is null or l.until > now()) and p.role is distinct from 'admin'
        order by l.created_at desc limit 200
      ) x
    ), '[]'),
    'events', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.last_at desc) from (
        select e.id, e.user_id, p.display_name, u.email::text as email, e.kind, e.level, e.hits, e.ip, e.last_at, e.seen
        from private.security_events e
        join public.profiles p on p.id = e.user_id
        join auth.users u on u.id = e.user_id
        where e.kind <> 'quota' or e.hits >= 10
        order by e.last_at desc limit 50
      ) x
    ), '[]'),
    'discord', (select s.discord_webhook is not null from private.security_settings s where s.id = 1)
  );
end;
$$;

-- For the red number in the admin menu.
create or replace function public.admin_security_unseen()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  return (select count(*) from private.security_events e where not e.seen and (e.kind <> 'quota' or e.hits >= 10));
end;
$$;

create or replace function public.admin_security_seen()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  update private.security_events set seen = true where not seen and (kind <> 'quota' or hits >= 10);
end;
$$;

-- p_hours null: until opened again.
create or replace function public.admin_lock_account(p_user uuid, p_hours integer default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  if exists (select 1 from public.profiles p where p.id = p_user and p.role = 'admin') then
    raise exception 'cannot_lock_admin' using errcode = 'P0001';
  end if;
  if p_hours is not null and p_hours not between 1 and 8760 then raise exception 'bad_hours' using errcode = '22023'; end if;
  insert into private.account_locks (user_id, until, auto)
  values (p_user, now() + make_interval(hours => p_hours), false)
  on conflict (user_id) do update set until = excluded.until, auto = false, created_at = now();
end;
$$;

-- Opening an account also clears its strikes, so it starts again from 15 minutes.
create or replace function public.admin_unlock_account(p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  delete from private.account_locks where user_id = p_user;
  update private.security_events set forgiven = true where user_id = p_user and kind = 'burst' and not forgiven;
end;
$$;

-- The lock of one account, for its page in the admin area.
create or replace function public.admin_account_lock(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  return (
    select jsonb_build_object('until', l.until, 'auto', l.auto)
    from private.account_locks l where l.user_id = p_user and (l.until is null or l.until > now())
  );
end;
$$;

-- Saves the Discord address (null turns alerts off) and sends a first message. The address is never read back.
create or replace function public.admin_set_discord(p_url text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  update private.security_settings set discord_webhook = nullif(btrim(p_url), '') where id = 1;
  perform private.notify_discord('✅ Đã nối với MiuLingo. Khi có tài khoản bất thường, cảnh báo sẽ hiện ở đây.');
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_security()', 'admin_security_unseen()', 'admin_security_seen()', 'admin_lock_account(uuid, integer)',
    'admin_unlock_account(uuid)', 'admin_account_lock(uuid)', 'admin_set_discord(text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

/* ───────── Cleaning up ───────── */

select cron.schedule('security-watch-cleanup', '17 20 * * *', $$
  delete from private.api_hits where minute < now() - interval '30 days';
  delete from private.security_events where last_at < now() - interval '30 days';
  delete from private.account_locks where until < now() - interval '1 day';
$$);
