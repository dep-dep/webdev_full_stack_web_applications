/**
 * File: components/logout-button.tsx
 * Author: Isaac (adapted from the Supabase starter kit)
 * Date: 2026-12-01
 * Description: The navbar's Logout button.
 * Inputs: a click from the signed-in user.
 * Processing: signs the user out of Supabase in the browser, then does a full page load
 * of the login page. A full load matters because the navbar lives in the root layout,
 * which Next.js does not re-render on normal client-side navigation, so the old email
 * and role would otherwise stay on screen.
 * Output: the user is signed out and the navbar shows Sign in / Sign up again.
 * Modified by Isaac (2026-12-04): full page load instead of router.push() +
 * router.refresh(), which could cancel each other (see login-form.tsx).
 */

"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Sign out, then load the login page from scratch so the navbar updates
  const handleLogout = async () => {
    setIsLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.assign("/auth/login");
  };

  return (
    <Button size="sm" onClick={handleLogout} disabled={isLoggingOut}>
      {isLoggingOut ? "Logging out..." : "Logout"}
    </Button>
  );
}
