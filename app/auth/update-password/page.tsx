/**
 * File: app/auth/update-password/page.tsx
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: The /auth/update-password page, where a user who followed a password-
 * reset email chooses a new password.
 * Inputs: none directly; the user types their new password into the UpdatePasswordForm.
 * Processing: the page only centres the form in the space between the navbar and footer.
 * The reset link has already signed the user in through /auth/confirm, so the form can
 * change their password.
 * Output: the update-password form, centred on the page.
 */

import { UpdatePasswordForm } from "@/components/update-password-form";

export default function Page() {
  return (
    <div className="flex flex-1 w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <UpdatePasswordForm />
      </div>
    </div>
  );
}
