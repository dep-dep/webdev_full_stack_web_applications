/**
 * File: components/logout-button.tsx
 * Author: Isaac (adapted from the Supabase starter kit)
 * Date: 2026-12-01
 * Description: The navbar's Logout button.
 * Inputs: a click from the signed-in user.
 * Processing: signs the user out of Supabase in the browser, sends them to the login
 * page, then refreshes the server-rendered parts of the page. The refresh matters
 * because the navbar lives in the root layout, which Next.js does not re-render on
 * normal navigation, so without it the old email and role would stay on screen.
 * Output: the user is signed out and the navbar shows Sign in / Sign up again.
 */

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Sign out, go to the login page, and refresh the navbar
  const handleLogout = async () => {
    setIsLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <Button size="sm" onClick={handleLogout} disabled={isLoggingOut}>
      {isLoggingOut ? "Logging out..." : "Logout"}
    </Button>
  );
}
