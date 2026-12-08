import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-24">
      <p className="font-mono text-sm text-ink-muted">404</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight">This page isn&apos;t here.</h1>
      <p className="mt-4 text-ink-muted">
        The link may be old, or the page may have moved. Nothing you did broke it.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-md bg-accent px-4 py-2 font-medium text-accent-ink hover:opacity-90"
      >
        Go to the home page
      </Link>
    </main>
  );
}
