import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, safeNext } from "@/lib/supabase/server";
import { ConfirmAgeForm } from "./confirm-age-form";

export const metadata: Metadata = { title: "One quick check" };

export default async function ConfirmAgePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect("/sign-in");
  return (
    <>
      <div>
        <h1 className="font-display text-4xl tracking-tight">One quick check</h1>
        <p className="mt-2 text-ink-muted">Aether is for adults during the pilot. Confirm your age to continue.</p>
      </div>
      <ConfirmAgeForm next={next} />
    </>
  );
}
