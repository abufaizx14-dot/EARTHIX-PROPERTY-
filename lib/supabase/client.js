import { createBrowserClient } from "@supabase/ssr";
let client = null;
// Browser client: anon key only. The service-role key is never used anywhere in this project.
export function getSupabase() {
  if (!client) client = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return client;
}
