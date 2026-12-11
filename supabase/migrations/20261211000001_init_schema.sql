-- PinkLingo — initial schema
-- Tables, Row Level Security, profile trigger and server-side game RPCs.

-- ─────────────────────────────────────────────────────────────
-- 1. Profiles (extends auth.users)
-- ─────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique check (username ~ '^[a-zA-Z0-9_]{3,24}$'),
  display_name text check (char_length(display_name) <= 50),
  avatar_url text,
  xp integer not null default 0 check (xp >= 0),
  coins integer not null default 100 check (coins >= 0),
  streak_days integer not null default 0,
  best_streak integer not null default 0,
  last_study_date date,
  daily_goal_xp integer not null default 50 check (daily_goal_xp between 10 and 500),
  mascot_config jsonb not null default '{"skin": "default", "accessory": "none"}',
  owned_items text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Users may edit only their cosmetic fields. XP, coins and streak change only
-- through the security-definer functions below, so a client can't award itself points.
alter table public.profiles enable row level security;
create policy "profiles are readable by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "users update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke update on public.profiles from authenticated, anon;
grant update (username, display_name, avatar_url, daily_goal_xp) on public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- 2. Decks & vocabularies
-- ─────────────────────────────────────────────────────────────
create table public.decks (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  description text,
  emoji text default '📚',
  level text not null default 'Beginner' check (level in ('Beginner', 'Intermediate', 'Advanced')),
  cover_image text,
  is_public boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index decks_created_by_idx on public.decks (created_by);

alter table public.decks enable row level security;
create policy "public decks or own decks are readable" on public.decks
  for select to authenticated using (is_public or created_by = (select auth.uid()));
create policy "users create own decks" on public.decks
  for insert to authenticated with check (created_by = (select auth.uid()) and is_public = false);
create policy "users update own decks" on public.decks
  for update to authenticated using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()) and is_public = false);
create policy "users delete own decks" on public.decks
  for delete to authenticated using (created_by = (select auth.uid()));

create table public.vocabularies (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks (id) on delete cascade,
  word text not null,
  phonetic text,
  meaning_vi text not null,
  part_of_speech text,
  example_en text,
  example_vi text,
  audio_url text,
  image_url text,
  position integer not null default 0
);
create index vocabularies_deck_id_idx on public.vocabularies (deck_id, position);

alter table public.vocabularies enable row level security;
create policy "vocab readable when deck readable" on public.vocabularies
  for select to authenticated using (
    exists (select 1 from public.decks d where d.id = deck_id and (d.is_public or d.created_by = (select auth.uid())))
  );
create policy "users write vocab in own decks" on public.vocabularies
  for all to authenticated
  using (exists (select 1 from public.decks d where d.id = deck_id and d.created_by = (select auth.uid())))
  with check (exists (select 1 from public.decks d where d.id = deck_id and d.created_by = (select auth.uid())));

-- ─────────────────────────────────────────────────────────────
-- 3. Spaced repetition progress (SM-2)
-- ─────────────────────────────────────────────────────────────
create table public.user_vocab_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  vocab_id uuid not null references public.vocabularies (id) on delete cascade,
  repetition integer not null default 0,
  interval_days integer not null default 0,
  ease_factor double precision not null default 2.5,
  next_review_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  status text not null default 'learning' check (status in ('new', 'learning', 'mastered')),
  unique (user_id, vocab_id)
);
create index user_vocab_progress_due_idx on public.user_vocab_progress (user_id, next_review_at);
create index user_vocab_progress_vocab_idx on public.user_vocab_progress (vocab_id);

alter table public.user_vocab_progress enable row level security;
create policy "users manage own progress" on public.user_vocab_progress
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- 4. Personal notebook (words saved from videos / AI chats)
-- ─────────────────────────────────────────────────────────────
create table public.notebook_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  word text not null,
  phonetic text,
  meaning_vi text,
  part_of_speech text,
  context_sentence text,
  source text,
  created_at timestamptz not null default now(),
  unique (user_id, word)
);
alter table public.notebook_words enable row level security;
create policy "users manage own notebook" on public.notebook_words
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- 5. Videos
-- ─────────────────────────────────────────────────────────────
create table public.videos (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  description text,
  youtube_id text not null,
  thumbnail_url text,
  level text check (level in ('Beginner', 'Intermediate', 'Advanced')),
  category text,
  duration_seconds integer,
  subtitles jsonb not null, -- [{ "start": 1.2, "end": 4.5, "en": "...", "vi": "..." }]
  created_at timestamptz not null default now()
);
alter table public.videos enable row level security;
create policy "videos readable by signed-in users" on public.videos
  for select to authenticated using (true);

-- ─────────────────────────────────────────────────────────────
-- 6. AI speaking sessions
-- ─────────────────────────────────────────────────────────────
create table public.ai_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  scenario_id text not null,
  scenario_title text not null,
  messages jsonb not null default '[]',
  overall_score integer check (overall_score between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_sessions_user_idx on public.ai_sessions (user_id, created_at desc);
alter table public.ai_sessions enable row level security;
create policy "users manage own ai sessions" on public.ai_sessions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Daily AI quota, written only by the server function below.
create table public.ai_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  usage_date date not null default current_date,
  calls integer not null default 0,
  primary key (user_id, usage_date)
);
alter table public.ai_usage enable row level security;
create policy "users read own ai usage" on public.ai_usage
  for select to authenticated using (user_id = (select auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- 7. Activity log (source of truth for XP, daily goal and stats)
-- ─────────────────────────────────────────────────────────────
create table public.activity_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity text not null,
  ref_id text,
  score integer,
  xp_earned integer not null default 0,
  coins_earned integer not null default 0,
  created_at timestamptz not null default now()
);
create index activity_log_user_idx on public.activity_log (user_id, created_at desc);
alter table public.activity_log enable row level security;
create policy "users read own activity" on public.activity_log
  for select to authenticated using (user_id = (select auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- 8. Shop
-- ─────────────────────────────────────────────────────────────
create table public.shop_items (
  id text primary key,
  name text not null,
  description text,
  category text not null check (category in ('accessory', 'skin')),
  price integer not null check (price >= 0),
  emoji text,
  sort_order integer not null default 0
);
alter table public.shop_items enable row level security;
create policy "shop readable by signed-in users" on public.shop_items
  for select to authenticated using (true);
