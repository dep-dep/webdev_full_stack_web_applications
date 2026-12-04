/**
 * File: lib/supabase/client.ts
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: Creates the Supabase client used in the browser (client components such
 * as the login and logout buttons).
 * Inputs: the project URL and publishable key from NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
 * Processing: createBrowserClient() from @supabase/ssr builds a client that keeps the
 * user's session in cookies, so the server can read the same session. The publishable
 * key is safe in the browser because Row Level Security decides what each user may do.
 * Output: a Supabase client for browser code.
 */

import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
