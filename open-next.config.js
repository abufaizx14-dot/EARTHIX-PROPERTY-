import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Pages are rendered per request (live Supabase data), so no incremental cache is needed.
export default defineCloudflareConfig({});
