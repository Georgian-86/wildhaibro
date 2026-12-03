-- Wild Hai Bro: the story is saved before the student picks a variant, so
-- product_preference starts empty and is filled in when the gift is claimed.
-- Any existing check on allowed variants still applies to non-empty values. Safe to re-run.
alter table public.submissions alter column product_preference drop not null;

-- Older live tables used a different timestamp column name; the app reads created_at.
alter table public.submissions add column if not exists created_at timestamptz not null default now();
