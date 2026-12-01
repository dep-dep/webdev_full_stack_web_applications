/**
 * File: lib/auth.ts
 * Author: Isaac
 * Date: 2026-12-01
 * Description: Server-side helper that answers "who is signed in, and are they an admin?"
 * for any server component or server action in the IMR movie portal.
 * Inputs: the Supabase session cookie sent with the current request.
 * Processing: the session is verified with Supabase (getClaims), then the user's row in
 * the "profiles" table is read to find their role. React's cache() makes sure this only
 * happens once per request, even when the navbar and the page both ask for the user.
 * Output: a CurrentUser object ({ id, email, role }), or null when nobody is signed in.
 * Note: hiding buttons in the UI is not security on its own; the database's RLS policies
 * still block non-admins from changing movies even if they bypass the UI.
 */

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** The small, safe slice of user data that pages and components need. */
export type CurrentUser = {
  id: string;
  email: string | null;
  role: UserRole;
};

// ---------------------------------------------------------------------------
// getCurrentUser
// ---------------------------------------------------------------------------

/**
 * Returns the signed-in user with their role, or null if nobody is signed in.
 * Reads cookies, so any component that calls it must sit inside a <Suspense> boundary
 * (required by Next.js when cacheComponents is enabled).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();

  // Verify the session cookie and read the user's id and email from it
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims) {
    return null;
  }

  // Look up the user's role. If the profile is missing for any reason,
  // fall back to the safest role: viewer.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: profile?.role === "admin" ? "admin" : "viewer",
  };
});
