# Changes in this version (2026-10-19)

1. **Form spam protection can no longer be bypassed.** Public tables have no insert policy any more. `/api/submit/*` (Turnstile + rate limit) writes with the server-only `SUPABASE_SERVICE_ROLE_KEY`. New file: `lib/supabase/admin.js`.
2. **Admin save cannot wipe listings.** `lib/app/backend.js` now writes only changed rows and deletes only rows this admin panel had loaded. The last property can also be deleted now.
3. **Rent view is an allowlist.** `rent_listings_public` exposes only `details`, not "everything except a few keys".
4. **Submit route:** rent listing + request are all-or-nothing, missing ids get a generated id, duplicate ids return `duplicate_id`, requests above 120,000 characters return `too_large`.
5. **Middleware:** visitors without a Supabase cookie skip the Supabase call; if Supabase is down, public pages still open.
6. **Meeting slots:** concurrent bookings are serialised (advisory lock), so a slot holds at most 2.
7. Rate-limit message says "wait a minute" (limit is 60 s).

## You must do before deploying
- Existing Supabase project: run `supabase/patch-2026-10-19-security.sql` once in SQL Editor. (New project: `schema.sql` already includes it.)
- Add Cloudflare **Secret** `SUPABASE_SERVICE_ROLE_KEY` (Supabase > Project Settings > API > service_role). Without it every form returns an error. Never prefix it with NEXT_PUBLIC_.

## Not changed (known)
- Server-rendered pages share a few module-level variables (`LANG_NOW`, brand, store). Under heavy concurrent traffic a page could briefly render with another request's language/brand. Needs a larger refactor to pass the language through React context.
- Form photos are stored as base64 inside JSON rows (works, but heavy). Moving them to the `property-images` bucket is a later improvement.
- Not built or run here (no network): run `npm install && npm run build` once before deploying.
