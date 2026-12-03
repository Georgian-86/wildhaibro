-- Wild Hai Bro: one registration per mobile number. Safe to re-run.
-- Matches on the last 10 digits, so "+91 98xxxxxxxx" and "98xxxxxxxx" count as the same number.
-- Skipped (with a notice) if existing data already has duplicates; the app still blocks new ones.
do $$ begin
  if exists (
    select 1 from public.participants
    where phone is not null and phone <> ''
    group by right(regexp_replace(phone, '\D', '', 'g'), 10)
    having count(*) > 1
  ) then
    raise notice 'participants has duplicate phone numbers; unique index skipped. Run the query in the comment below, resolve, and re-run.';
    -- select right(regexp_replace(phone,'\D','','g'),10) as num, array_agg(email) from participants
    --   where phone <> '' group by 1 having count(*) > 1;
  else
    create unique index if not exists participants_phone_uidx
      on public.participants (right(regexp_replace(phone, '\D', '', 'g'), 10))
      where phone is not null and phone <> '';
  end if;
end $$;
