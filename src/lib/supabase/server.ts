/**
 * Golvisión · Supabase server client
 *
 * Used ONLY in Server Components, Server Actions, and Route Handlers.
 * Uses the SERVICE_ROLE key for full DB access — never expose to the browser.
 *
 * If SUPABASE_SERVICE_ROLE_KEY is missing, falls back to the anon key so the
 * app can still start (read-only operations will still work).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function createServerClient(): SupabaseClient {
  const url     = process.env.NEXT_PUBLIC_SUPABASE_URL        ?? "";
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY        ?? "";
  const anon    = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY    ?? "";

  const key = service || anon;

  if (!url || !key) {
    console.warn(
      "[Golvisión] Supabase server env vars not set. " +
      "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.",
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Lazily-created singleton.
 * One instance per server process — safe for Next.js because server modules
 * are evaluated once and shared across requests.
 */
let _client: SupabaseClient | null = null;

export function getServerClient(): SupabaseClient {
  if (!_client) {
    _client = createServerClient();
  }
  return _client;
}
