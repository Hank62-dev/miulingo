-- Activation codes last 7 days. An unused code past that is replaced by a fresh one the next time
-- anyone looks at it (the admin's list) or tries it, so no scheduled job is needed. Accounts that
-- are already activated are not touched.

alter table private.activation_codes
  add column issued_at timestamptz not null default now(),
  add column old_code text;
update private.activation_codes set issued_at = created_at;

-- Returns 'ok', 'wrong', 'expired' or 'locked' (5 wrong tries lock entry for 15 minutes).
create or replace function public.activate_account(p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  entered text := lower(btrim(coalesce(p_code, '')));
  r private.activation_codes%rowtype;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into r from private.activation_codes where user_id = uid for update;
  if not found or r.activated_at is not null then return 'ok'; end if;
  if r.issued_at <= now() - interval '7 days' then
    update private.activation_codes set old_code = r.code, code = private.new_activation_code(), issued_at = now()
    where user_id = uid returning * into r;
  end if;
  if r.fails_since is null or r.fails_since <= now() - interval '15 minutes' then
    r.fails := 0;
    r.fails_since := now();
  end if;
  if r.fails >= 5 then return 'locked'; end if;
  if entered = r.code then
    update private.activation_codes set activated_at = now(), fails = 0, fails_since = null, old_code = null where user_id = uid;
    return 'ok';
  end if;
  -- Their own last code, just too late: an honest mistake, not a guess.
  if entered = r.old_code then return 'expired'; end if;
  update private.activation_codes set fails = r.fails + 1, fails_since = r.fails_since where user_id = uid;
  return case when r.fails + 1 >= 5 then 'locked' else 'wrong' end;
end;
$$;

-- The result gains expires_at and renewed, so the function has to be made again.
drop function public.admin_activation_codes();
create function public.admin_activation_codes()
returns table (user_id uuid, display_name text, email text, email_confirmed boolean, code text, created_at timestamptz, activated_at timestamptz, expires_at timestamptz, renewed boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  update private.activation_codes c set old_code = c.code, code = private.new_activation_code(), issued_at = now()
  where c.activated_at is null and c.issued_at <= now() - interval '7 days';
  return query
    select c.user_id, p.display_name, u.email::text, u.email_confirmed_at is not null, c.code, c.created_at, c.activated_at,
      c.issued_at + interval '7 days', c.old_code is not null
    from private.activation_codes c
    join public.profiles p on p.id = c.user_id
    join auth.users u on u.id = c.user_id
    order by (c.activated_at is not null), coalesce(c.activated_at, c.created_at) desc
    limit 500;
end;
$$;
revoke all on function public.admin_activation_codes() from public, anon;
grant execute on function public.admin_activation_codes() to authenticated;
