/**
 * File: app/auth/sign-up-success/page.tsx
 * Author: Supabase Next.js starter kit (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: The page shown right after someone creates an account.
 * Inputs: none; users are sent here by the sign-up form after Supabase accepts the new
 * account.
 * Processing: it shows a fixed thank-you message that asks the user to confirm their
 * email before signing in. That step only applies when "Confirm email" is turned on in
 * Supabase; with it off, the new account can sign in straight away.
 * Output: a card that tells the user their sign-up worked and what to do next.
 */

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Page() {
  return (
    <div className="flex flex-1 w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">
                Thank you for signing up!
              </CardTitle>
              <CardDescription>Check your email to confirm</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                You&apos;ve successfully signed up. Please check your email to
                confirm your account before signing in.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
