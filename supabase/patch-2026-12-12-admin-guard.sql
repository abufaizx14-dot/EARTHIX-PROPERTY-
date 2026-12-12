-- Admin login lock (run once in Supabase > SQL Editor).
-- Rule, per admin e-mail:  3 wrong tries -> locked 30 min -> 1 try -> locked 1 hour -> 1 try -> locked 24 hours -> 1 try -> 24 hours (repeats).
-- A correct login clears everything. The counting is done here in the database, so it cannot be skipped from the browser.

create table if not exists public.admin_login_guard (
  key          text primary key,                 -- "e:" + sha256(email) from the website, "u:" + user id from the Supabase hook
  stage        int  not null default 0,          -- how many locks so far (0 = none)
  fails        int  not null default 0,          -- wrong tries since the last lock
  locked_until timestamptz,
  updated_at   timestamptz not null default now()
);
alter table public.admin_login_guard enable row level security;   -- no policy on purpose: nobody can read or write it from the browser
revoke all on public.admin_login_guard from anon, authenticated;

create or replace function public.admin_guard_status(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.admin_login_guard; secs int; allowed int;
begin
  select * into r from public.admin_login_guard where key = p_key;
  if not found or r.updated_at < now() - interval '30 days' and coalesce(r.locked_until, now()) <= now() then
    return jsonb_build_object('locked_for', 0, 'tries_left', 3, 'stage', 0);
  end if;
  secs := greatest(0, ceil(extract(epoch from (coalesce(r.locked_until, now()) - now())))::int);
  allowed := case when r.stage = 0 then 3 else 1 end;
  return jsonb_build_object('locked_for', secs, 'tries_left', case when secs > 0 then 0 else greatest(0, allowed - r.fails) end, 'stage', r.stage);
end $$;

create or replace function public.admin_guard_attempt(p_key text, p_ok boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.admin_login_guard; allowed int; nf int; ns int; lock_for interval;
begin
  insert into public.admin_login_guard(key) values (p_key) on conflict (key) do nothing;
  select * into r from public.admin_login_guard where key = p_key for update;       -- one attempt at a time per key
  if r.updated_at < now() - interval '30 days' and coalesce(r.locked_until, now()) <= now() then
    update public.admin_login_guard set stage = 0, fails = 0, locked_until = null where key = p_key;
    r.stage := 0; r.fails := 0; r.locked_until := null;
  end if;
  if r.locked_until is not null and r.locked_until > now() then                       -- locked: nothing counts, nothing succeeds
    return public.admin_guard_status(p_key);
  end if;
  if p_ok then
    update public.admin_login_guard set stage = 0, fails = 0, locked_until = null, updated_at = now() where key = p_key;
    return jsonb_build_object('locked_for', 0, 'tries_left', 3, 'stage', 0);
  end if;
  allowed := case when r.stage = 0 then 3 else 1 end;
  nf := r.fails + 1;
  if nf >= allowed then
    ns := r.stage + 1;
    lock_for := case ns when 1 then interval '30 minutes' when 2 then interval '1 hour' else interval '24 hours' end;
    update public.admin_login_guard set stage = ns, fails = 0, locked_until = now() + lock_for, updated_at = now() where key = p_key;
  else
    update public.admin_login_guard set fails = nf, updated_at = now() where key = p_key;
  end if;
  return public.admin_guard_status(p_key);
end $$;

revoke all on function public.admin_guard_status(text) from public, anon, authenticated;
revoke all on function public.admin_guard_attempt(text, boolean) from public, anon, authenticated;
grant execute on function public.admin_guard_status(text), public.admin_guard_attempt(text, boolean) to service_role, supabase_auth_admin;

-- Second layer (hard stop even if someone calls Supabase directly, skipping the website):
-- Supabase Dashboard > Authentication > Hooks > "Password verification attempt" > choose  public.hook_password_verification_attempt
-- (Supabase offers this hook on some plans only. If it is not available, the website route /api/admin/login still enforces the rule.)
create or replace function public.hook_password_verification_attempt(event jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text := 'u:' || (event ->> 'user_id'); st jsonb;
begin
  st := public.admin_guard_status(k);
  if (st ->> 'locked_for')::int > 0 then
    return jsonb_build_object('decision', 'reject', 'message', 'Too many wrong tries. Login is locked. Try again later.');
  end if;
  perform public.admin_guard_attempt(k, coalesce((event ->> 'valid')::boolean, false));
  return jsonb_build_object('decision', 'continue');
end $$;
revoke all on function public.hook_password_verification_attempt(jsonb) from public, anon, authenticated;
grant execute on function public.hook_password_verification_attempt(jsonb) to supabase_auth_admin;
