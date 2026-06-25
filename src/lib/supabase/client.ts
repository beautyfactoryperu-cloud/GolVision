/**
 * Golvisión · Supabase browser client
 *
 * Used in Client Components ("use client") and browser-side code.
 * Never passes the service role key — uses the public anon key only.
 */
import { createClient } from "@supabase/supabase-js";

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL  ?? "";
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

if (!supabaseUrl || !supabaseAnon) {
  // This warning fires at module evaluation time in the browser.
  // It does NOT throw so that local-mode still works without env vars.
  if (typeof window !== "undefined") {
    console.warn(
      "[Golvisión] Supabase env vars not set — browser client will not work. " +
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
}

export const supabaseBrowser = createClient(supabaseUrl, supabaseAnon, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
