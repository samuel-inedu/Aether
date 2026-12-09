import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Sign-in problem" };

const MESSAGES: Record<string, string> = {
  otp_expired: "That link has expired. Sign in, or sign up again, and we'll send a fresh one.",
  access_denied: "Sign-in was cancelled. You can try again whenever you're ready.",
  provider: "That sign-in option isn't available right now. Try email instead.",
  missing_token: "That link is incomplete. Open it again from the email, or copy the whole address.",
  bad_code_verifier: "Sign-in started in a different browser. Start again here.",
};

export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason = "" } = await searchParams;
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">We couldn&apos;t sign you in</h1>
      <p className="text-ink-muted">{MESSAGES[reason] ?? "Something went wrong with that link. Try signing in again."}</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/sign-in" className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 py-2 font-medium text-accent-ink">
          Sign in
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-md border border-border-strong px-4 py-2">
          Home
        </Link>
      </div>
    </>
  );
}
