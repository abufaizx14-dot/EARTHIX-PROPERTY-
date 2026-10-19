import { createClient } from "@supabase/supabase-js";

// SERVER ONLY. Used by /api/submit/* to write public form data after Turnstile + rate-limit checks.
// The key is a Cloudflare Secret (SUPABASE_SERVICE_ROLE_KEY). It must never be NEXT_PUBLIC_ and never be imported by a client component.
export function getAdminSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
