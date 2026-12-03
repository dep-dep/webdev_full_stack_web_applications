/**
 * File: app/auth/login/page.tsx
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: The /auth/login page, where existing users sign in to the IMR portal.
 * Inputs: none directly; the user types their email and password into the LoginForm.
 * Processing: the page only centres the form in the space between the navbar and footer.
 * Logged-out visitors who try to open /movies are redirected here by the proxy.
 * Output: the login form, centred on the page.
 */

import { LoginForm } from "@/components/login-form";

export default function Page() {
  return (
    <div className="flex flex-1 w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <LoginForm />
      </div>
    </div>
  );
}
