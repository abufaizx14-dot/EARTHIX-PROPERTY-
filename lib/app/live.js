import { publicProp } from "@/lib/app/sample";
import { getDb } from "@/lib/app/store";
import { SEED_PROPERTIES, SEED_REVIEWS } from "@/lib/app/seed";

// Live data (admin edits show on the site). Kept apart from the admin module so the public pages do not pull the whole admin into their JS.
export function allProps() { return (getDb().properties || SEED_PROPERTIES).filter((p) => p.visible !== false).map(publicProp); }

export function allReviews() { return (getDb().reviews || SEED_REVIEWS).filter((r) => r.visible !== false && !r.pending); }
