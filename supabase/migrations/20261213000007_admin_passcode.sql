-- Admin passcode: the admin area stays locked until the admin enters a second password.
-- Unlocking issues a per-device token (kept in an httpOnly cookie, sent to PostgREST as the
-- x-admin-unlock header). is_admin() now needs both the admin role and a live token, so
-- RLS keeps admin writes closed even for a stolen login session without the passcode.
-- The passcode itself is set outside migrations (only its bcrypt hash is stored).

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.admin_passcode (
  id smallint primary key default 1 check (id = 1),
  hash text not null,
  updated_at timestamptz not null default now()
);

create table private.admin_unlocks (
  token_hash text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null
);
create index admin_unlocks_user_idx on private.admin_unlocks (user_id);

create table private.admin_unlock_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  ok boolean not null,
  at timestamptz not null default now()
);
create index admin_unlock_attempts_user_at_idx on private.admin_unlock_attempts (user_id, at desc);

-- The role alone: used to show the lock screen instead of a 404.
create or replace function public.has_admin_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.role = 'admin' from public.profiles p where p.id = (select auth.uid())), false);
$$;
revoke all on function public.has_admin_role() from public, anon;
grant execute on function public.has_admin_role() to authenticated;

-- Admin role plus an unexpired unlock token for this user, sent with the request.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_admin_role() and exists (
    select 1
    from private.admin_unlocks u
    where u.user_id = (select auth.uid())
      and u.expires_at > now()
      and u.token_hash = encode(
        extensions.digest(coalesce(current_setting('request.headers', true)::json ->> 'x-admin-unlock', ''), 'sha256'),
        'hex'
      )
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Checks the passcode and returns a fresh 12-hour token, or null when it is wrong.
-- Five wrong tries within 15 minutes lock unlocking for that account for the rest of the window.
create or replace function public.admin_unlock(passcode text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  stored text;
  token text;
begin
  if not public.has_admin_role() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if (select count(*) from private.admin_unlock_attempts a where a.user_id = uid and not a.ok and a.at > now() - interval '15 minutes') >= 5 then
    raise exception 'too_many_attempts' using errcode = 'P0001';
  end if;
  select hash into stored from private.admin_passcode where id = 1;
  if stored is null or extensions.crypt(coalesce(passcode, ''), stored) <> stored then
    insert into private.admin_unlock_attempts (user_id, ok) values (uid, false);
    return null;
  end if;
  insert into private.admin_unlock_attempts (user_id, ok) values (uid, true);
  delete from private.admin_unlocks where user_id = uid and expires_at <= now();
  token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.admin_unlocks (token_hash, user_id, expires_at)
  values (encode(extensions.digest(token, 'sha256'), 'hex'), uid, now() + interval '12 hours');
  return token;
end;
$$;
revoke all on function public.admin_unlock(text) from public, anon;
grant execute on function public.admin_unlock(text) to authenticated;

-- Ends the unlock for the token sent with this request.
create or replace function public.admin_lock()
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  delete from private.admin_unlocks
  where user_id = (select auth.uid())
    and token_hash = encode(
      extensions.digest(coalesce(current_setting('request.headers', true)::json ->> 'x-admin-unlock', ''), 'sha256'),
      'hex'
    );
$$;
revoke all on function public.admin_lock() from public, anon;
grant execute on function public.admin_lock() to authenticated;
