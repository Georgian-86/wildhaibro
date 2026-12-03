-- Wild Hai Bro: colleges in DB, attendance check-in, gift claims, admin audit log.
-- Run once in the Supabase SQL Editor (after schema.sql). Safe to re-run.

-- 1. Colleges ---------------------------------------------------------------
-- If an older, differently shaped "colleges" table exists (no "name" column),
-- keep its data as colleges_legacy and create the one this app expects.
do $$ begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'colleges')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'colleges' and column_name = 'name') then
    if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'colleges_legacy') then
      raise exception 'Both colleges (old shape) and colleges_legacy exist. Rename or drop one, then re-run.';
    end if;
    alter table public.colleges rename to colleges_legacy;
    raise notice 'Old colleges table renamed to colleges_legacy.';
  end if;
end $$;

create table if not exists public.colleges (
  id text primary key,
  name text not null,
  city text not null default 'Kolkata',
  venue text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  phase2_grace_minutes int not null default 60 check (phase2_grace_minutes >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint colleges_time_order check (ends_at > starts_at)
);

insert into public.colleges (id, name, venue, starts_at, ends_at, sort_order) values
  ('jad-univ',     'Jadavpur University',             'Main Auditorium',         '2027-01-15 10:00+05:30', '2027-01-15 18:00+05:30', 1),
  ('pres-univ',    'Presidency University',           'Baker Lab Grounds',       '2027-01-17 10:00+05:30', '2027-01-17 18:00+05:30', 2),
  ('st-xav',       'St. Xavier''s College',           'Central Courtyard',       '2027-01-19 10:00+05:30', '2027-01-19 18:00+05:30', 3),
  ('calc-univ',    'University of Calcutta',          'Senate Hall Quadrangle',  '2027-01-21 10:00+05:30', '2027-01-21 18:00+05:30', 4),
  ('scott-church', 'Scottish Church College',         'College Lawn',            '2027-01-23 10:00+05:30', '2027-01-23 18:00+05:30', 5),
  ('heritage-it',  'Heritage Institute of Technology','Heritage Open Arena',     '2027-01-25 10:00+05:30', '2027-01-25 18:00+05:30', 6),
  ('uem-kol',      'UEM Kolkata',                     'University Amphitheatre', '2027-01-27 10:00+05:30', '2027-01-27 18:00+05:30', 7),
  ('techno-india', 'Techno India Salt Lake',          'Main Fest Ground',        '2027-01-29 10:00+05:30', '2027-01-29 18:00+05:30', 8),
  ('amity-kol',    'Amity University Kolkata',        'Central Plaza',           '2027-01-31 10:00+05:30', '2027-01-31 18:00+05:30', 9),
  ('sister-niv',   'Sister Nivedita University',      'SNU Arena Grounds',       '2027-02-02 10:00+05:30', '2027-02-02 18:00+05:30', 10)
on conflict (id) do nothing;

-- 2. Participants: attendance ----------------------------------------------
alter table public.participants add column if not exists checked_in_at timestamptz;
alter table public.participants add column if not exists checked_in_by text;
create index if not exists participants_college_idx on public.participants (college_id);
create index if not exists participants_pass_code_idx on public.participants (pass_code);

-- Drop any old foreign key from participants to the renamed legacy table.
do $$ declare c record; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.participants'::regclass and contype = 'f'
             and confrelid = to_regclass('public.colleges_legacy') loop
    execute format('alter table public.participants drop constraint %I', c.conname);
    raise notice 'Dropped old foreign key % (pointed at colleges_legacy).', c.conname;
  end loop;
end $$;

-- Legacy "Other" rows have college_id null; NOT VALID skips checking old rows.
do $$ begin
  alter table public.participants
    add constraint participants_college_fk foreign key (college_id) references public.colleges(id) not valid;
exception when duplicate_object then null; end $$;

-- 3. Submissions: one per participant --------------------------------------
-- Skipped (with a notice) if old data already has duplicates; the app still enforces it.
do $$ begin
  if exists (select 1 from public.submissions group by participant_id having count(*) > 1) then
    raise notice 'submissions has duplicate participant_id rows; unique index skipped. Resolve duplicates and re-run.';
  else
    create unique index if not exists submissions_participant_uidx on public.submissions (participant_id);
  end if;
end $$;

-- 4. Gift claims -------------------------------------------------------------
create table if not exists public.gift_claims (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null unique references public.participants(id) on delete cascade,
  claim_code text not null unique,
  variant text not null,
  created_at timestamptz not null default now(),
  redeemed_at timestamptz,
  redeemed_by text,
  voided_at timestamptz,
  void_reason text
);

-- 5. Admin audit log ---------------------------------------------------------
create table if not exists public.admin_events (
  id bigint generated always as identity primary key,
  action text not null,
  participant_id uuid references public.participants(id) on delete set null,
  actor text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists admin_events_created_idx on public.admin_events (created_at desc);

-- 6. RLS: server-only access (secret key), no anon policies -----------------
alter table public.colleges enable row level security;
alter table public.gift_claims enable row level security;
alter table public.admin_events enable row level security;

-- 7. Dashboard stats views. security_invoker => RLS applies to the caller, so the
--    publishable key sees nothing; the server (secret key) sees everything.
create or replace view public.admin_college_stats with (security_invoker = true) as
select p.college_id,
       count(*)              as registered,
       count(p.checked_in_at) as checked_in,
       count(s.id)           as stories,
       count(g.id) filter (where g.voided_at is null)                           as claims,
       count(g.id) filter (where g.redeemed_at is not null and g.voided_at is null) as redeemed
from public.participants p
left join public.submissions s on s.participant_id = p.id
left join public.gift_claims g on g.participant_id = p.id
group by p.college_id;

create or replace view public.admin_variant_stats with (security_invoker = true) as
select variant,
       count(*)            as claims,
       count(redeemed_at)  as redeemed
from public.gift_claims
where voided_at is null
group by variant;
