/**
 * File: lib/supabase/server.ts
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: Creates the Supabase client used on the server (server components, server
 * actions and route handlers).
 * Inputs: the project URL and publishable key from the environment, and the cookies of
 * the current request.
 * Processing: createServerClient() from @supabase/ssr reads the user's session from the
 * request cookies, so every database query runs as that user and Row Level Security
 * applies. A new client is made for each request instead of sharing one.
 * Output: a Supabase client for server code that acts as the signed-in user.
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Especially important if using Fluid compute: Don't put this client in a
 * global variable. Always create a new client within each function when using
 * it.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have proxy refreshing
            // user sessions.
          }
        },
      },
    },
  );
}
