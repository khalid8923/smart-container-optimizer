import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

let cached: { url: string; client: SupabaseClient } | null = null;

/**
 * Returns a browser Supabase client using only the public anon/publishable key,
 * or null when cloud saving is not configured. Auth persistence is disabled:
 * this app has no accounts or sessions.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config.configured) return null;

  if (cached && cached.url === config.url) return cached.client;

  const client = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { "x-application-name": "smart-container-optimizer" },
    },
  });

  cached = { url: config.url, client };
  return client;
}
