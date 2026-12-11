-- Sprint 3: videos can be YouTube clips or narrated stories (browser TTS),
-- and learners can import their own YouTube videos.
alter table public.videos
  add column source text not null default 'youtube' check (source in ('youtube', 'story')),
  add column created_by uuid references public.profiles (id) on delete cascade,
  add column is_public boolean not null default true,
  add column cover_emoji text,
  alter column youtube_id drop not null;

alter table public.videos
  add constraint videos_youtube_needs_id check (source <> 'youtube' or youtube_id is not null);

create index videos_created_by_idx on public.videos (created_by);

drop policy "videos readable by signed-in users" on public.videos;
create policy "public or own videos are readable" on public.videos
  for select to authenticated using (is_public or created_by = (select auth.uid()));
create policy "users import own videos" on public.videos
  for insert to authenticated with check (created_by = (select auth.uid()) and is_public = false);
create policy "users update own videos" on public.videos
  for update to authenticated using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()) and is_public = false);
create policy "users delete own videos" on public.videos
  for delete to authenticated using (created_by = (select auth.uid()));

-- Tracks which videos a learner has finished, for the library badges.
create table public.video_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  video_id uuid not null references public.videos (id) on delete cascade,
  watched_lines integer not null default 0,
  best_dictation integer,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create index video_progress_video_idx on public.video_progress (video_id);
alter table public.video_progress enable row level security;
create policy "users manage own video progress" on public.video_progress
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
