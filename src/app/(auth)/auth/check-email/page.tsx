import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">Check your email</h1>
      <p className="text-ink-muted">
        We sent a confirmation link to {email ? <strong className="text-ink">{email}</strong> : "your inbox"}. Open it to
        finish signing up. It works on any device and expires in an hour.
      </p>
      <p className="text-sm text-ink-muted">
        Nothing there after a few minutes? Check spam, or{" "}
        <Link href="/sign-up" className="text-accent underline underline-offset-2">
          try again with a different address
        </Link>
        .
      </p>
    </>
  );
}
