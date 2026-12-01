/**
 * File: components/auth-button.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The right-hand side of the navbar, which changes depending on who is
 * signed in.
 * Inputs: the current user, read on the server with getCurrentUser().
 * Processing: if someone is signed in, their email and a role badge (Admin or Viewer)
 * are shown with a logout button; if nobody is signed in, Sign in and Sign up buttons
 * are shown instead. Because it reads the session cookie, the navbar renders it inside
 * a <Suspense> boundary so the rest of the page is not held up.
 * Output: the user's email, role badge and logout button, or the sign-in/sign-up links.
 */

import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

export async function AuthButton() {
  const currentUser = await getCurrentUser();

  // Signed in: email, role badge, logout
  if (currentUser) {
    const isAdmin = currentUser.role === "admin";

    return (
      <div className="flex items-center gap-3">
        <span className="hidden max-w-[16rem] truncate text-muted-foreground md:inline">
          {currentUser.email}
        </span>
        <Badge variant={isAdmin ? "default" : "secondary"}>
          {isAdmin ? "Admin" : "Viewer"}
        </Badge>
        <LogoutButton />
      </div>
    );
  }

  // Signed out: sign in and sign up
  return (
    <div className="flex gap-2">
      <Button asChild size="sm" variant="outline">
        <Link href="/auth/login">Sign in</Link>
      </Button>
      <Button asChild size="sm" variant="default">
        <Link href="/auth/sign-up">Sign up</Link>
      </Button>
    </div>
  );
}
