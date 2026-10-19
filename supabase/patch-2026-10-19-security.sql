-- ───────────── security patch (2026-10-19) ─────────────
-- Run once in Supabase > SQL Editor on an existing project. Safe to re-run. (Already included in schema.sql for new projects.)

-- 1) Public form tables no longer accept direct inserts from the browser: every submission must pass /api/submit
--    (Turnstile + rate limit), which writes with the server-only service-role key.
drop policy if exists enquiries_insert   on public.enquiries;
drop policy if exists meetings_insert    on public.meetings;
drop policy if exists requests_insert    on public.requests;
drop policy if exists messages_insert    on public.messages;
drop policy if exists subscribers_insert on public.subscribers;
drop policy if exists rent_owner_insert  on public.rent_listings;
revoke insert on public.enquiries, public.meetings, public.requests, public.messages, public.subscribers, public.rent_listings from anon, authenticated;

-- 2) The public rent view now exposes an allowlist (only "details") instead of "everything except a few keys".
create or replace view public.rent_listings_public as
  select id, category, block, locality, rent, area, unit,
         jsonb_build_object('details', coalesce(data -> 'details', '{}'::jsonb)) as data,
         created_at
  from public.rent_listings
  where status = 'approved';
revoke all on public.rent_listings_public from anon, authenticated;
grant select on public.rent_listings_public to anon, authenticated;

-- 3) Meeting slot cap: serialise concurrent bookings of the same slot so two people cannot both take the last place.
create or replace function public.meetings_slot_cap() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.meet_date::text || '|' || new.slot));
  if (select count(*) from public.meetings where meet_date = new.meet_date and slot = new.slot and status <> 4) >= 2 then
    raise exception 'slot_full';
  end if;
  return new;
end $$;
