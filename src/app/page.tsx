import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { SecondaryButton } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";

async function currentUser() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;
  const { data: profile } = await supabase.from("profile").select("display_name, is_adult").eq("id", id).maybeSingle();
  return { id, name: profile?.display_name ?? null, isAdult: profile?.is_adult ?? false };
}

export default async function HomePage() {
  const user = await currentUser();
  if (user && !user.isAdult) redirect("/welcome/confirm-age");

  return (
    <>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <span className="font-display text-2xl tracking-tight">Aether</span>
        <nav aria-label="Account" className="flex items-center gap-3">
          {user ? (
            <form action={signOut}>
              <SecondaryButton type="submit">Sign out</SecondaryButton>
            </form>
          ) : (
            <>
              <Link href="/sign-in" className="inline-flex min-h-11 items-center px-3 text-ink hover:text-accent">
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 py-2 font-medium text-accent-ink hover:opacity-90"
              >
                Join
              </Link>
            </>
          )}
        </nav>
      </header>
      <main id="main" className="mx-auto grid max-w-5xl gap-12 px-6 py-16 md:grid-cols-[1fr_16rem] md:py-24">
        <section>
          {user ? <p className="mb-4 font-mono text-sm text-ink-muted">Signed in{user.name ? ` as ${user.name}` : ""}.</p> : null}
          <h1 className="font-display text-5xl leading-tight tracking-tight md:text-6xl">Where AI-powered work earns trust.</h1>
          <p className="mt-6 max-w-[68ch] text-lg text-ink-muted">
            Show the work, the decisions behind it and proof that it holds up. Get hired for it.
          </p>
        </section>
        <aside className="border-l border-line pl-6 font-mono text-sm text-ink-muted" aria-label="Status">
          <p>Building in the open.</p>
          <p className="mt-2">Phase 1, slice 0.</p>
        </aside>
      </main>
    </>
  );
}
