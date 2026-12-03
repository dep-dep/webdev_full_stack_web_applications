/**
 * File: app/auth/sign-up/page.tsx
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: The /auth/sign-up page, where new users create an account.
 * Inputs: none directly; the user types their email and password into the SignUpForm.
 * Processing: the page only centres the form in the space between the navbar and footer.
 * Every new account is given the viewer role by a database trigger; admins are promoted
 * in the Supabase dashboard.
 * Output: the sign-up form, centred on the page.
 */

import { SignUpForm } from "@/components/sign-up-form";

export default function Page() {
  return (
    <div className="flex flex-1 w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <SignUpForm />
      </div>
    </div>
  );
}
