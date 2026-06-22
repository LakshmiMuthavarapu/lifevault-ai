-- Create assets table
create table public.assets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  category text not null,
  name text not null,
  provider text,
  policy_number text,
  nominee text,
  value numeric,
  valuation_amount numeric,
  currency_code text default 'USD',
  expiry_date text,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security for more details.
alter table public.assets enable row level security;

-- Create policies

-- 1. Policy for SELECT
-- Users can only view their own assets.
create policy "Users can view their own assets"
on public.assets for select
using ( auth.uid() = user_id );

-- 2. Policy for INSERT
-- Users can only insert their own assets.
create policy "Users can insert their own assets"
on public.assets for insert
with check ( auth.uid() = user_id );

-- 3. Policy for UPDATE
-- Users can only update their own assets.
create policy "Users can update their own assets"
on public.assets for update
using ( auth.uid() = user_id );

-- 4. Policy for DELETE
-- Users can only delete their own assets.
create policy "Users can delete their own assets"
on public.assets for delete
using ( auth.uid() = user_id );
