-- Activation codes: while the admin has the switch on, every new account gets its own random
-- 6-character code and stays outside the app until it is entered. The admin reads the code in
-- the admin area and passes it on. Accounts made while the switch is off get no row here and are
-- never asked, so the people already learning are not affected.

create table private.activation_settings (
  id smallint primary key default 1 check (id = 1),
  required boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into private.activation_settings (id) values (1);

create table private.activation_codes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  code text not null check (code ~ '^[a-z0-9]{6}$'),
  created_at timestamptz not null default now(),
  activated_at timestamptz,
  fails smallint not null default 0,
  fails_since timestamptz
);

-- 6 characters from a-z and 0-9, from the cryptographic generator.
create or replace function private.new_activation_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(substr('abcdefghijklmnopqrstuvwxyz0123456789', 1 + ((get_byte(b, i * 2) * 256 + get_byte(b, i * 2 + 1)) % 36), 1), '' order by i)
  from (select extensions.gen_random_bytes(12) as b offset 0) r, generate_series(0, 5) i;
$$;
revoke all on function private.new_activation_code() from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  if (select s.required from private.activation_settings s where s.id = 1) then
    insert into private.activation_codes (user_id, code) values (new.id, private.new_activation_code());
  end if;
  return new;
end;
$$;

-- True when the signed-in account still has to enter its code.
create or replace function public.needs_activation()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.activation_codes c
    join private.activation_settings s on s.id = 1 and s.required
    where c.user_id = (select auth.uid()) and c.activated_at is null
  ) and not public.has_admin_role();
$$;
revoke all on function public.needs_activation() from public, anon;
grant execute on function public.needs_activation() to authenticated;

-- Checks a code: 'ok', 'wrong' or 'locked' (5 wrong tries lock the account's entry for 15 minutes).
-- The outcome is returned, not raised, so the failed try is kept.
create or replace function public.activate_account(p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  r private.activation_codes%rowtype;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into r from private.activation_codes where user_id = uid for update;
  if not found or r.activated_at is not null then return 'ok'; end if;
  if r.fails_since is null or r.fails_since <= now() - interval '15 minutes' then
    r.fails := 0;
    r.fails_since := now();
  end if;
  if r.fails >= 5 then return 'locked'; end if;
  if lower(btrim(coalesce(p_code, ''))) = r.code then
    update private.activation_codes set activated_at = now(), fails = 0, fails_since = null where user_id = uid;
    return 'ok';
  end if;
  update private.activation_codes set fails = r.fails + 1, fails_since = r.fails_since where user_id = uid;
  return case when r.fails + 1 >= 5 then 'locked' else 'wrong' end;
end;
$$;
revoke all on function public.activate_account(text) from public, anon;
grant execute on function public.activate_account(text) to authenticated;

-- Admin: the switch.
create or replace function public.admin_activation_required()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  return (select s.required from private.activation_settings s where s.id = 1);
end;
$$;
revoke all on function public.admin_activation_required() from public, anon;
grant execute on function public.admin_activation_required() to authenticated;

create or replace function public.admin_set_activation_required(p_required boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  update private.activation_settings set required = coalesce(p_required, false), updated_at = now() where id = 1;
end;
$$;
revoke all on function public.admin_set_activation_required(boolean) from public, anon;
grant execute on function public.admin_set_activation_required(boolean) to authenticated;

-- Admin: accounts with a code, the waiting ones first.
create or replace function public.admin_activation_codes()
returns table (user_id uuid, display_name text, email text, email_confirmed boolean, code text, created_at timestamptz, activated_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  return query
    select c.user_id, p.display_name, u.email::text, u.email_confirmed_at is not null, c.code, c.created_at, c.activated_at
    from private.activation_codes c
    join public.profiles p on p.id = c.user_id
    join auth.users u on u.id = c.user_id
    order by (c.activated_at is not null), coalesce(c.activated_at, c.created_at) desc
    limit 500;
end;
$$;
revoke all on function public.admin_activation_codes() from public, anon;
grant execute on function public.admin_activation_codes() to authenticated;

-- The real gate. A restrictive policy is ANDed with every other policy, so an account without its
-- code reads and writes nothing, even when it calls the API directly. New tables need one too.
do $$
declare t text;
begin
  foreach t in array array[
    'activity_log', 'ai_sessions', 'ai_usage', 'content_drafts', 'decks', 'learning_plans', 'lessons', 'notebook_words',
    'placement_results', 'plan_tasks', 'scenarios', 'shop_items', 'speaking_mistakes', 'user_vocab_progress',
    'video_progress', 'videos', 'vocabularies'
  ] loop
    execute format(
      'create policy "activated accounts only" on public.%I as restrictive for all to authenticated using (not (select public.needs_activation())) with check (not (select public.needs_activation()))',
      t
    );
  end loop;
end $$;
-- Profiles: the activation page still needs the account's own row.
create policy "activated accounts only" on public.profiles as restrictive for select to authenticated
  using (id = (select auth.uid()) or not (select public.needs_activation()));

-- The security-definer game functions bypass policies; stop them where they spend AI turns or give XP.
create or replace function private.require_activation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.needs_activation() then raise exception 'activation_required' using errcode = '42501'; end if;
  return new;
end;
$$;
revoke all on function private.require_activation() from public, anon, authenticated;
create trigger require_activation before insert on public.ai_usage for each row execute function private.require_activation();
create trigger require_activation before insert on public.activity_log for each row execute function private.require_activation();
