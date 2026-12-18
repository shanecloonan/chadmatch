import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const PLACEHOLDER_URL = "https://placeholder.supabase.co";
const PLACEHOLDER_KEY = "public-anon-key";

export function supabaseKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
}

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && supabaseKey());
}

let browser: SupabaseClient | null = null;

export function createBrowserSupabase() {
  if (browser) return browser;
  browser = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || PLACEHOLDER_URL,
    supabaseKey() || PLACEHOLDER_KEY,
    {
      auth: {
        // /auth/callback reads the email link itself, including hash tokens.
        // Auto-detection would consume a PKCE code before that page can tell a
        // missing verifier (Mail's in-app browser) from an expired link.
        detectSessionInUrl: false,
      },
    },
  );
  return browser;
}
