-- Wild Hai Bro schema (reconstructed from app code). Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  pass_token text not null unique,
  pass_code text not null,
  full_name text not null,
  email text not null,
  phone text,
  college_id text,
  college_other text,
  year_of_study text,
  instagram_handle text,
  goat_rapper text,
  generated_rap_name text,
  fragrance_preference text,
  coupon_code text,
  consent_terms boolean not null default false,
  consent_marketing boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists participants_email_idx on public.participants (email);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  product_preference text not null,
  tag_confirmed boolean not null default false,
  story_screenshot_urls text[] not null default '{}',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table public.participants enable row level security;
alter table public.submissions enable row level security;

-- No anon policies on purpose: with RLS enabled and no policies, the publishable (anon) key
-- cannot read or write these tables. The app accesses them server-side with SUPABASE_SECRET_KEY.
-- If your existing project already has permissive anon policies, drop them:
--   drop policy if exists "<policy name>" on public.participants;  (list: select * from pg_policies;)
