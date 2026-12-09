import type { Metadata } from "next";
import Link from "next/link";
import { ProviderButtons } from "../providers";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Join Aether" };

export default function SignUpPage() {
  return (
    <>
      <div>
        <h1 className="font-display text-4xl tracking-tight">Join Aether</h1>
        <p className="mt-2 text-ink-muted">Show your work, prove it holds up, and get hired for it. Free.</p>
      </div>
      <ProviderButtons />
      <SignUpForm />
      <p className="text-sm text-ink-muted">
        Already have an account?{" "}
        <Link href="/sign-in" className="text-accent underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </>
  );
}
