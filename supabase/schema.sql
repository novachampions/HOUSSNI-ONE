-- HOUSSNI ONE database schema
-- Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_name text not null,
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  starts_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Server credentials are stored as authenticated ciphertext only.
-- Plain username/password must never be written to this table.
create table if not exists public.server_configs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  encrypted_payload text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists one_active_server
on public.server_configs (is_active) where is_active = true;

create table if not exists public.admin_audit (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users(id) on delete set null,
  action text not null,
  target text,
  created_at timestamptz not null default now()
);

-- Create a profile for every new account. Role is always user by default.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.server_configs enable row level security;
alter table public.admin_audit enable row level security;

drop policy if exists "profile read self or admin" on public.profiles;
create policy "profile read self or admin" on public.profiles
for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "profile update self display name" on public.profiles;
create policy "profile update self display name" on public.profiles
for update to authenticated using (id = auth.uid())
with check (id = auth.uid() and role = 'user');

drop policy if exists "subscriptions read own or admin" on public.subscriptions;
create policy "subscriptions read own or admin" on public.subscriptions
for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "server configs admin only" on public.server_configs;
create policy "server configs admin only" on public.server_configs
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "audit admin read" on public.admin_audit;
create policy "audit admin read" on public.admin_audit
for select to authenticated using (public.is_admin());

-- No client-side policies for inserting/updating subscriptions or audit rows.
-- Those operations must be performed by trusted Edge Functions.
