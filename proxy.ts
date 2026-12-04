/**
 * File: proxy.ts
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: The Next.js proxy (called middleware in older versions of Next.js), which
 * runs before every matching request.
 * Inputs: every request except static files and images, as set by the matcher in config.
 * Processing: it hands the request to updateSession() in lib/supabase/proxy.ts, which
 * refreshes the Supabase session cookie and sends signed-out visitors to the login page.
 * Output: the response from updateSession(): the page with fresh cookies, or a redirect
 * to /auth/login.
 */

import { updateSession } from "@/lib/supabase/proxy";
import { type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
