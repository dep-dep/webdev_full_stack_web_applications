/**
 * File: app/auth/confirm/route.ts
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: Route handler that finishes email-based sign-in steps, such as confirming
 * a new account or opening a password-reset link.
 * Inputs: a GET request from the link in a Supabase email, with token_hash, type, and an
 * optional next path in the query string.
 * Processing: the one-time token is sent to Supabase with verifyOtp(). If Supabase
 * accepts it, the user's session cookie is set; if the token is missing, expired or
 * invalid, the error message is passed along instead.
 * Output: a redirect to the next path (the home page by default) on success, or to
 * /auth/error with the reason on failure.
 * Modified by Isaac (2026-12-04): the next path must be a path on this site (starting
 * with a single "/"), so a crafted email link cannot send users to another website, and
 * the error message is URL-encoded before it is added to the error page's address.
 */

import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  // Only allow paths on this site ("/movies"), never "//evil.com" or "https://..."
  const requestedNext = searchParams.get("next") ?? "/";
  const isSafePath =
    requestedNext.startsWith("/") &&
    !requestedNext.startsWith("//") &&
    !requestedNext.startsWith("/\\");
  const next = isSafePath ? requestedNext : "/";

  if (token_hash && type) {
    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      // redirect user to specified redirect URL or root of app
      redirect(next);
    } else {
      // redirect the user to an error page with some instructions
      redirect(`/auth/error?error=${encodeURIComponent(error.message)}`);
    }
  }

  // redirect the user to an error page with some instructions
  redirect(`/auth/error?error=${encodeURIComponent("No token hash or type")}`);
}
