/**
 * File: app/auth/forgot-password/page.tsx
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: The /auth/forgot-password page, where users ask for a password-reset
 * email.
 * Inputs: none directly; the user types their email into the ForgotPasswordForm.
 * Processing: the page only centres the form in the space between the navbar and footer.
 * All of the work (sending the reset email and showing errors) happens inside
 * ForgotPasswordForm.
 * Output: the forgot-password form, centred on the page.
 */

import { ForgotPasswordForm } from "@/components/forgot-password-form";

export default function Page() {
  return (
    <div className="flex flex-1 w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
