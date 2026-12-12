-- EARTHIX PROPERTY – Supabase schema (Postgres + Auth + Storage)
-- Run the whole file once in: Supabase dashboard > SQL Editor.  Safe to re-run.
-- Row Level Security is ON for every table. The browser only ever uses the anon key.

create extension if not exists pgcrypto;

-- ───────────────────────── profiles ─────────────────────────
create table if not exists public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  email          text,
  name           text,
  phone          text,                       -- nullable: filled only if the user adds a phone later
  phone_verified boolean not null default false,
  role           text not null default 'user' check (role in ('user','admin')),
  created_at     timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- is_admin(): true when the signed-in user has profiles.role = 'admin'
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ───────────────────────── site content (settings, locations) ─────────────────────────
create table if not exists public.site_json (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── properties ─────────────────────────
create table if not exists public.properties (
  id           text primary key,
  slug         text not null unique,
  visible      boolean not null default true,        -- published
  category     text,
  block        text,
  locality     text,
  price        numeric,
  listing_type text not null default 'sale',
  data         jsonb not null default '{}'::jsonb,   -- full property object used by the UI (titles in en/hi/ur, etc.)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists properties_visible_idx on public.properties (visible, updated_at);

create table if not exists public.reviews (
  id         text primary key,
  visible    boolean not null default true,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── rent listings (owner submitted, admin approved) ─────────────────────────
create table if not exists public.rent_listings (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users(id) on delete cascade,
  owner_name   text not null,
  owner_mobile text not null,          -- PRIVATE: never exposed publicly, admin only
  owner_email  text,
  status       text not null default 'pending' check (status in ('pending','approved','rejected')),
  category     text,
  block        text,
  locality     text,
  rent         numeric,
  area         numeric,
  unit         text,
  data         jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists rent_listings_owner_idx on public.rent_listings (owner_id);
create index if not exists rent_listings_status_idx on public.rent_listings (status);

-- Public view of approved listings: NO owner name, number or email.
-- (Owned by the table owner so it can read the table; anon gets this view only.)
create or replace view public.rent_listings_public as
  select id, category, block, locality, rent, area, unit,
         jsonb_build_object('details', coalesce(data -> 'details', '{}'::jsonb)) as data,
         created_at
  from public.rent_listings
  where status = 'approved';

-- ───────────────────────── enquiries, meetings, requests, messages, subscribers ─────────────────────────
create table if not exists public.enquiries (
  id text primary key, acct text, property_id text, property_title text,
  name text not null, mobile text not null, email text, message text,
  status int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.meetings (
  id text primary key, acct text, purpose text not null default 'buy',
  name text not null, mobile text not null, email text,
  meet_date date not null, slot text not null, bring_later boolean not null default false,
  status int not null default 2, created_at timestamptz not null default now()
);
create table if not exists public.requests (       -- sell / buy / rent requests from the forms
  id text primary key, type text not null check (type in ('sell','buy')),
  mobile text not null, name text not null, status int not null default 0,
  commission numeric, follow_up text, admin_notes text,
  data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(), name text not null, mobile text not null,
  message text not null, created_at timestamptz not null default now()
);
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(), email text not null unique, created_at timestamptz not null default now()
);

-- one time slot can hold at most 2 meetings (same rule as the booking form)
create or replace function public.meetings_slot_cap() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.meet_date::text || '|' || new.slot));
  if (select count(*) from public.meetings where meet_date = new.meet_date and slot = new.slot and status <> 4) >= 2 then
    raise exception 'slot_full';
  end if;
  return new;
end $$;
drop trigger if exists meetings_slot_cap_trg on public.meetings;
create trigger meetings_slot_cap_trg before insert on public.meetings for each row execute function public.meetings_slot_cap();

-- request tracking by ID + mobile number (returns only the status)
create or replace function public.track_item(p_id text, p_mobile text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('status', status) from (
    select status from public.requests where upper(id) = upper(p_id) and mobile = p_mobile
    union all select status from public.enquiries where upper(id) = upper(p_id) and mobile = p_mobile
    union all select status from public.meetings where upper(id) = upper(p_id) and mobile = p_mobile
  ) t limit 1
$$;
grant execute on function public.track_item(text, text) to anon, authenticated;

drop trigger if exists touch_properties on public.properties;
create trigger touch_properties before update on public.properties for each row execute function public.touch_updated_at();
drop trigger if exists touch_reviews on public.reviews;
create trigger touch_reviews before update on public.reviews for each row execute function public.touch_updated_at();
drop trigger if exists touch_site_json on public.site_json;
create trigger touch_site_json before update on public.site_json for each row execute function public.touch_updated_at();
drop trigger if exists touch_rent_listings on public.rent_listings;
create trigger touch_rent_listings before update on public.rent_listings for each row execute function public.touch_updated_at();

-- ───────────────────────── Row Level Security ─────────────────────────
alter table public.profiles       enable row level security;
alter table public.site_json      enable row level security;
alter table public.properties     enable row level security;
alter table public.reviews        enable row level security;
alter table public.rent_listings  enable row level security;
alter table public.enquiries      enable row level security;
alter table public.meetings       enable row level security;
alter table public.requests       enable row level security;
alter table public.messages       enable row level security;
alter table public.subscribers    enable row level security;

-- profiles: see/update your own row (name, phone only); admins see all. Nobody can change their own role.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from anon, authenticated;
grant update (name, phone) on public.profiles to authenticated;
drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- site_json: public read, admin write
drop policy if exists site_json_read on public.site_json;
create policy site_json_read on public.site_json for select using (true);
drop policy if exists site_json_admin on public.site_json;
create policy site_json_admin on public.site_json for all using (public.is_admin()) with check (public.is_admin());

-- properties / reviews: public sees published rows only
drop policy if exists properties_public_read on public.properties;
create policy properties_public_read on public.properties for select using (visible = true);
drop policy if exists properties_admin on public.properties;
create policy properties_admin on public.properties for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews for select using (visible = true);
drop policy if exists reviews_admin on public.reviews;
create policy reviews_admin on public.reviews for all using (public.is_admin()) with check (public.is_admin());

-- rent_listings: the base table is private. Owners see/edit only their own rows; admins see all.
-- Public reads approved listings through rent_listings_public (no contact details).
drop policy if exists rent_owner_select on public.rent_listings;
create policy rent_owner_select on public.rent_listings for select using (auth.uid() = owner_id);
drop policy if exists rent_owner_insert on public.rent_listings;   -- inserts only via /api/submit (service role)
drop policy if exists rent_owner_update on public.rent_listings;
create policy rent_owner_update on public.rent_listings for update to authenticated using (auth.uid() = owner_id and status = 'pending') with check (auth.uid() = owner_id and status = 'pending');
drop policy if exists rent_admin on public.rent_listings;
create policy rent_admin on public.rent_listings for all using (public.is_admin()) with check (public.is_admin());
revoke insert on public.enquiries, public.meetings, public.requests, public.messages, public.subscribers, public.rent_listings from anon, authenticated;
revoke all on public.rent_listings_public from anon, authenticated;
grant select on public.rent_listings_public to anon, authenticated;

-- enquiries / meetings / requests / messages / subscribers: NO public insert policy. /api/submit writes them with the server-only service-role key
-- after the Turnstile + rate-limit checks. Admins read and manage; signed-in users read their own rows.
-- Signed-in users can read their own rows (matched by the email they signed in with) for the dashboard.
drop policy if exists enquiries_insert on public.enquiries;   -- inserts only via /api/submit (service role)
drop policy if exists enquiries_select on public.enquiries;
create policy enquiries_select on public.enquiries for select using (public.is_admin() or (acct <> '' and acct = auth.jwt() ->> 'email'));
drop policy if exists enquiries_admin on public.enquiries;
create policy enquiries_admin on public.enquiries for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists enquiries_admin_del on public.enquiries;
create policy enquiries_admin_del on public.enquiries for delete using (public.is_admin());

drop policy if exists meetings_insert on public.meetings;   -- inserts only via /api/submit (service role)
drop policy if exists meetings_select on public.meetings;
create policy meetings_select on public.meetings for select using (public.is_admin() or (acct <> '' and acct = auth.jwt() ->> 'email'));
drop policy if exists meetings_admin on public.meetings;
create policy meetings_admin on public.meetings for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists meetings_admin_del on public.meetings;
create policy meetings_admin_del on public.meetings for delete using (public.is_admin());

drop policy if exists requests_insert on public.requests;   -- inserts only via /api/submit (service role)
drop policy if exists requests_select on public.requests;
create policy requests_select on public.requests for select using (public.is_admin() or ((data ->> 'acct') <> '' and (data ->> 'acct') = auth.jwt() ->> 'email'));
drop policy if exists requests_admin on public.requests;
create policy requests_admin on public.requests for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists requests_admin_del on public.requests;
create policy requests_admin_del on public.requests for delete using (public.is_admin());

drop policy if exists messages_insert on public.messages;   -- inserts only via /api/submit (service role)
drop policy if exists messages_admin on public.messages;
create policy messages_admin on public.messages for select using (public.is_admin());
drop policy if exists messages_admin_del on public.messages;
create policy messages_admin_del on public.messages for delete using (public.is_admin());

drop policy if exists subscribers_insert on public.subscribers;   -- inserts only via /api/submit (service role)
drop policy if exists subscribers_admin on public.subscribers;
create policy subscribers_admin on public.subscribers for select using (public.is_admin());
drop policy if exists subscribers_admin_del on public.subscribers;
create policy subscribers_admin_del on public.subscribers for delete using (public.is_admin());

-- ───────────────────────── Storage: bucket "property-images" (public read, admin upload) ─────────────────────────
insert into storage.buckets (id, name, public) values ('property-images', 'property-images', true) on conflict (id) do update set public = true;
drop policy if exists "property-images public read" on storage.objects;
create policy "property-images public read" on storage.objects for select using (bucket_id = 'property-images');
drop policy if exists "property-images admin insert" on storage.objects;
create policy "property-images admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'property-images' and public.is_admin());
drop policy if exists "property-images admin update" on storage.objects;
create policy "property-images admin update" on storage.objects for update to authenticated using (bucket_id = 'property-images' and public.is_admin());
drop policy if exists "property-images admin delete" on storage.objects;
create policy "property-images admin delete" on storage.objects for delete to authenticated using (bucket_id = 'property-images' and public.is_admin());


-- ───────────── DPDP Act 2023 / Rules 2025 (same as patch-2026-12-11-dpdp.sql) ─────────────
-- 1) Proof of consent: the server stamps the time and the version of the privacy notice the person agreed to.
--    (requests and rent listings keep the same proof inside their "data" JSON, under "consent".)
alter table public.enquiries   add column if not exists consent_at timestamptz, add column if not exists consent_version text;
alter table public.meetings    add column if not exists consent_at timestamptz, add column if not exists consent_version text;
alter table public.messages    add column if not exists consent_at timestamptz, add column if not exists consent_version text;
alter table public.subscribers add column if not exists consent_at timestamptz, add column if not exists consent_version text;

-- 2) Data-rights requests from the public "Your data rights" form (see, correct, erase, withdraw consent, grievance, nominee).
create table if not exists public.data_requests (
  id text primary key,
  kind text not null check (kind in ('access','correction','erasure','withdraw','grievance','nominate')),
  name text not null, mobile text not null, email text, details text,
  status int not null default 0,            -- 0 new, 1 identity checked, 2 done, 3 rejected (with a reason in admin_notes)
  admin_notes text, created_at timestamptz not null default now(), resolved_at timestamptz
);
alter table public.data_requests enable row level security;
drop policy if exists data_requests_admin on public.data_requests;
create policy data_requests_admin on public.data_requests for all using (public.is_admin()) with check (public.is_admin());
revoke insert on public.data_requests from anon, authenticated;   -- only /api/submit/rights (service role) can add rows

-- 3) Right to access: everything we hold for one mobile number, as JSON (admin only).
create or replace function public.dpdp_export_by_mobile(p_mobile text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'admin_only'; end if;
  return jsonb_build_object(
    'mobile', p_mobile, 'exported_at', now(),
    'requests',   coalesce((select jsonb_agg(to_jsonb(r)) from public.requests r where r.mobile = p_mobile), '[]'::jsonb),
    'enquiries',  coalesce((select jsonb_agg(to_jsonb(e)) from public.enquiries e where e.mobile = p_mobile), '[]'::jsonb),
    'meetings',   coalesce((select jsonb_agg(to_jsonb(m)) from public.meetings m where m.mobile = p_mobile), '[]'::jsonb),
    'messages',   coalesce((select jsonb_agg(to_jsonb(g)) from public.messages g where g.mobile = p_mobile), '[]'::jsonb),
    'rent_listings', coalesce((select jsonb_agg(to_jsonb(l)) from public.rent_listings l where l.owner_mobile = p_mobile), '[]'::jsonb)
  );
end $$;

-- 4) Right to erasure / withdrawal of consent: delete everything we hold for one mobile number (admin only). Returns how many rows went.
create or replace function public.dpdp_erase_by_mobile(p_mobile text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a int; b int; c int; d int; e int;
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'admin_only'; end if;
  delete from public.requests      where mobile = p_mobile; get diagnostics a = row_count;
  delete from public.enquiries     where mobile = p_mobile; get diagnostics b = row_count;
  delete from public.meetings      where mobile = p_mobile; get diagnostics c = row_count;
  delete from public.messages      where mobile = p_mobile; get diagnostics d = row_count;
  delete from public.rent_listings where owner_mobile = p_mobile; get diagnostics e = row_count;
  return jsonb_build_object('requests', a, 'enquiries', b, 'meetings', c, 'messages', d, 'rent_listings', e);
end $$;

-- 5) Erase a subscriber (unsubscribe) by email.
create or replace function public.dpdp_erase_subscriber(p_email text) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'admin_only'; end if;
  delete from public.subscribers where lower(email) = lower(p_email); get diagnostics n = row_count;
  return n;
end $$;

-- 6) Retention: delete personal data nobody needs any more. Keep this in step with RETENTION_MONTHS in lib/app/consent.js (12).
--    Enquiries, meetings and messages older than p_months, and requests that are Closed (status 5) and older than p_months.
--    Not scheduled by default. To run it every month on Supabase: select cron.schedule('dpdp-purge','0 3 1 * *','select public.dpdp_purge_stale(12)');
create or replace function public.dpdp_purge_stale(p_months int default 12) returns jsonb language plpgsql security definer set search_path = public as $$
declare a int; b int; c int; d int; cut timestamptz := now() - make_interval(months => p_months);
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'admin_only'; end if;
  delete from public.enquiries where created_at < cut; get diagnostics a = row_count;
  delete from public.meetings  where created_at < cut; get diagnostics b = row_count;
  delete from public.messages  where created_at < cut; get diagnostics c = row_count;
  delete from public.requests  where status = 5 and created_at < cut; get diagnostics d = row_count;
  return jsonb_build_object('enquiries', a, 'meetings', b, 'messages', c, 'closed_requests', d);
end $$;
revoke all on function public.dpdp_export_by_mobile(text), public.dpdp_erase_by_mobile(text), public.dpdp_erase_subscriber(text), public.dpdp_purge_stale(int) from public, anon;
grant execute on function public.dpdp_export_by_mobile(text), public.dpdp_erase_by_mobile(text), public.dpdp_erase_subscriber(text), public.dpdp_purge_stale(int) to authenticated;
