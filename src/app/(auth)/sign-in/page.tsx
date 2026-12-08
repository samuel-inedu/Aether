import type { Metadata } from "next";
import Link from "next/link";
import { safeNext } from "@/lib/supabase/server";
import { ProviderButtons } from "../providers";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in to Aether" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">Welcome back</h1>
      <ProviderButtons next={next} />
      <SignInForm next={next} />
      <p className="text-sm text-ink-muted">
        New here?{" "}
        <Link href="/sign-up" className="text-accent underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </>
  );
}
