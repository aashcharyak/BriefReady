-- BriefReady Supabase Schema (PostgreSQL + Row Level Security)
-- Run this in your Supabase SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Brief',
  raw_request text not null,
  analysis_json jsonb not null,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brief_replies (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.briefs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reply_text text not null,
  updates jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security so each user can only access and delete their own records
alter table public.briefs enable row level security;
alter table public.brief_replies enable row level security;

drop policy if exists "Users can view own briefs" on public.briefs;
create policy "Users can view own briefs"
  on public.briefs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own briefs" on public.briefs;
create policy "Users can insert own briefs"
  on public.briefs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own briefs" on public.briefs;
create policy "Users can update own briefs"
  on public.briefs for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own briefs" on public.briefs;
create policy "Users can delete own briefs"
  on public.briefs for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can view own brief replies" on public.brief_replies;
create policy "Users can view own brief replies"
  on public.brief_replies for select
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own brief replies" on public.brief_replies;
create policy "Users can delete own brief replies"
  on public.brief_replies for delete
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own brief replies" on public.brief_replies;
create policy "Users can insert own brief replies"
  on public.brief_replies for insert
  with check (auth.uid() = user_id);
