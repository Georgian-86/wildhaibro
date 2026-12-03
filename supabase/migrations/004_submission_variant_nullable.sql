-- Wild Hai Bro: the story is saved before the student picks a variant, so
-- product_preference starts empty and is filled in when the gift is claimed.
-- Any existing check on allowed variants still applies to non-empty values. Safe to re-run.
alter table public.submissions alter column product_preference drop not null;
