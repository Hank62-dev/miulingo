-- Study reminders: one push notification a day, at the hour the learner picked, only if they have not studied yet.
-- pg_cron looks every five minutes and calls the app only when there is something to send. The app proves itself
-- with a secret kept here, collects the messages, and pushes them. The key pair for web push is made by the app
-- on its first call and kept here too, so nothing has to be set by hand.

create table private.push_settings (
  id smallint primary key default 1 check (id = 1),
  url text not null default 'https://miulingo.vercel.app/api/nhac-hoc',
  secret text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  public_key text,
  private_key text
);
insert into private.push_settings (id) values (1);

create table private.study_reminders (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  remind_at time not null check (remind_at between '05:00' and '22:30'),
  last_sent_on date
);

-- One row per browser. The app posts to these addresses, so only real push services are accepted.
create table private.push_devices (
  endpoint text primary key check (
    char_length(endpoint) <= 1000 and
    endpoint ~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
  ),
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  created_at timestamptz not null default now()
);
create index push_devices_user_idx on private.push_devices (user_id, created_at desc);

-- Extra guard on top of the closed schema: no policies, so no direct access.
alter table private.push_settings enable row level security;
alter table private.study_reminders enable row level security;
alter table private.push_devices enable row level security;

/* ───────── For the learner ───────── */

-- The hour, whether this browser gets the reminder, and the key a browser needs to subscribe.
create function public.my_reminder(p_endpoint text default null)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'at', (select to_char(r.remind_at, 'HH24:MI') from private.study_reminders r where r.user_id = (select auth.uid())),
    'here', exists (select 1 from private.push_devices d where d.user_id = (select auth.uid()) and d.endpoint = p_endpoint),
    'key', (select s.public_key from private.push_settings s where s.id = 1)
  );
$$;

create function public.save_reminder(p_at text, p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  vn timestamp := now() at time zone 'Asia/Ho_Chi_Minh';
  today_sent date := case when vn::time >= p_at::time then vn::date end; -- too late for today: start tomorrow
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if public.needs_activation() or public.is_account_locked() then raise exception 'account closed' using errcode = '42501'; end if;

  insert into private.study_reminders (user_id, remind_at, last_sent_on) values (uid, p_at::time, today_sent)
  on conflict (user_id) do update
  set remind_at = excluded.remind_at, last_sent_on = greatest(private.study_reminders.last_sent_on, excluded.last_sent_on);

  -- A browser belongs to whoever switched it on last.
  insert into private.push_devices (endpoint, user_id, p256dh, auth) values (p_endpoint, uid, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  delete from private.push_devices d
  where d.user_id = uid
    and d.endpoint not in (select k.endpoint from private.push_devices k where k.user_id = uid order by k.created_at desc limit 5);
end;
$$;

-- Switches this browser off; with no browser left the hour goes too.
create function public.stop_reminder(p_endpoint text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.push_devices where user_id = (select auth.uid()) and endpoint = p_endpoint;
  delete from private.study_reminders r
  where r.user_id = (select auth.uid()) and not exists (select 1 from private.push_devices d where d.user_id = r.user_id);
end;
$$;

/* ───────── For the sender ───────── */

-- Due for two hours from the chosen time, so a short outage does not skip the day.
create function private.due_reminders()
returns setof uuid
language sql stable security definer set search_path = '' as $$
  select r.user_id
  from private.study_reminders r
  join public.profiles p on p.id = r.user_id
  cross join (select now() at time zone 'Asia/Ho_Chi_Minh' as t) vn
  where r.last_sent_on is distinct from vn.t::date
    and p.last_study_date is distinct from vn.t::date
    and vn.t - (vn.t::date + r.remind_at) between interval '0' and interval '2 hours'
    and exists (select 1 from private.push_devices d where d.user_id = r.user_id)
    and not exists (select 1 from private.account_locks l where l.user_id = r.user_id and (l.until is null or l.until > now()));
$$;

-- Hands out what is due and marks it sent in the same step, so nobody is reminded twice.
create function public.claim_reminders(p_secret text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s private.push_settings%rowtype;
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  due jsonb;
begin
  select * into s from private.push_settings where id = 1;
  if p_secret is distinct from s.secret then raise exception 'forbidden' using errcode = '42501'; end if;
  if s.public_key is null then return jsonb_build_object('public_key', null, 'private_key', null, 'due', '[]'::jsonb); end if;

  with picked as (
    select r.user_id from private.study_reminders r
    where r.user_id in (select private.due_reminders())
    limit 100 for update skip locked
  ), sent as (
    update private.study_reminders r set last_sent_on = today from picked where r.user_id = picked.user_id returning r.user_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth,
    'streak', case when p.last_study_date = today - 1 then p.streak_days else 0 end,
    'cards', (select count(*) from public.user_vocab_progress v where v.user_id = p.id and v.next_review_at <= now()),
    'mistakes', (select count(*) from public.speaking_mistakes m where m.user_id = p.id and not m.mastered and m.next_review_at <= now())
  )), '[]'::jsonb) into due
  from sent
  join public.profiles p on p.id = sent.user_id
  join private.push_devices d on d.user_id = sent.user_id;

  return jsonb_build_object('public_key', s.public_key, 'private_key', s.private_key, 'due', due);
end;
$$;

-- Only fills an empty place: changing the keys would silence every browser already subscribed.
create function public.set_push_keys(p_secret text, p_public text, p_private text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is distinct from (select secret from private.push_settings where id = 1) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_public !~ '^[A-Za-z0-9_-]{87}$' or p_private !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'invalid keys'; end if;
  update private.push_settings set public_key = p_public, private_key = p_private where id = 1 and public_key is null;
end;
$$;

-- Browsers that the push service says are gone.
create function public.drop_push_devices(p_secret text, p_endpoints text[])
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is distinct from (select secret from private.push_settings where id = 1) then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from private.push_devices where endpoint = any (p_endpoints);
end;
$$;

create function private.ping_reminders()
returns void
language plpgsql security definer set search_path = '' as $$
declare s private.push_settings%rowtype;
begin
  select * into s from private.push_settings where id = 1;
  if s.public_key is not null and not exists (select 1 from private.due_reminders()) then return; end if;
  perform net.http_post(
    url := s.url,
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || s.secret),
    timeout_milliseconds := 30000
  );
end;
$$;

revoke all on function public.my_reminder(text), public.save_reminder(text, text, text, text), public.stop_reminder(text) from public, anon;
grant execute on function public.my_reminder(text), public.save_reminder(text, text, text, text), public.stop_reminder(text) to authenticated;
-- The app calls these without a learner's session; the secret is the gate.
revoke all on function public.claim_reminders(text), public.set_push_keys(text, text, text), public.drop_push_devices(text, text[]) from public, authenticated;
grant execute on function public.claim_reminders(text), public.set_push_keys(text, text, text), public.drop_push_devices(text, text[]) to anon;
revoke all on function private.due_reminders(), private.ping_reminders() from public, anon, authenticated;

select cron.schedule('study-reminders', '*/5 * * * *', 'select private.ping_reminders()');
