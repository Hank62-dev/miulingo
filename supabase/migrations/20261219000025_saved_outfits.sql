-- Outfits a learner put together and kept, to change Miu's whole look in one tap.
-- Wearing one goes through save_outfit(), which checks that every piece is owned.
create table public.saved_outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 24),
  skin text not null default 'default' check (skin ~ '^[a-z0-9-]{1,40}$'),
  head text not null default 'none' check (head ~ '^[a-z0-9-]{1,40}$'),
  face text not null default 'none' check (face ~ '^[a-z0-9-]{1,40}$'),
  pet text not null default 'none' check (pet ~ '^[a-z0-9-]{1,40}$'),
  created_at timestamptz not null default now(),
  -- The same outfit is kept once.
  unique (user_id, skin, head, face, pet)
);

alter table public.saved_outfits enable row level security;
revoke all on public.saved_outfits from anon, authenticated;
grant select, delete on public.saved_outfits to authenticated;
grant insert (name, skin, head, face, pet) on public.saved_outfits to authenticated;

create policy "learners keep their own outfits" on public.saved_outfits
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "activated accounts only" on public.saved_outfits as restrictive
  for all to authenticated using (not (select public.needs_activation())) with check (not (select public.needs_activation()));
create policy "unlocked accounts only" on public.saved_outfits as restrictive
  for all to authenticated using (not (select public.is_account_locked())) with check (not (select public.is_account_locked()));

-- At most 12 each.
create function private.limit_saved_outfits() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profiles where id = new.user_id for update;
  if (select count(*) from public.saved_outfits where user_id = new.user_id) >= 12 then
    raise exception 'too many outfits';
  end if;
  return new;
end;
$$;
revoke all on function private.limit_saved_outfits() from public, anon, authenticated;

create trigger limit_saved_outfits before insert on public.saved_outfits
  for each row execute function private.limit_saved_outfits();
