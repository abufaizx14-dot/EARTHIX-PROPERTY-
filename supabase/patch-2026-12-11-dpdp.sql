-- ───────────── DPDP Act 2023 / DPDP Rules 2025 patch (2026-12-11) ─────────────
-- Run once in Supabase > SQL Editor on an existing project. Safe to re-run. (Already appended to schema.sql for new projects.)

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
