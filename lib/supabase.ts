import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url =
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://qzkvuxsjkhlkgbunuyex.supabase.co";

const key =
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_7u1W045tgc34UgRQd6CU9w_9bSQh0Yo";

let cached: SupabaseClient | null = null;

/** Server-side Supabase client (publishable key + RLS). */
export function supabaseServer(): SupabaseClient {
  if (!cached) {
    cached = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}

export const WORKSPACE = "public";
