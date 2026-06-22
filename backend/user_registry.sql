-- Create user_registry table for admin user listing
-- This table tracks all users who have logged in, used for admin dashboard visibility
create table if not exists public.user_registry (
  id uuid primary key,
  email text not null unique,
  name text,
  user_metadata jsonb,
  raw_user_meta_data jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_seen timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.user_registry enable row level security;

-- Policy: Anyone can insert/update (for self-registration on login)
create policy "Users can register themselves"
on public.user_registry for insert
with check ( true );

-- Policy: Admins can view all users (or anyone can view - adjust as needed)
create policy "Public read access for user_registry"
on public.user_registry for select
using ( true );

-- Policy: Users can update their own record
create policy "Users can update their own registry"
on public.user_registry for update
using ( auth.uid() = id );

-- Create index for fast queries
create index if not exists idx_user_registry_email on public.user_registry(email);
create index if not exists idx_user_registry_created_at on public.user_registry(created_at);
