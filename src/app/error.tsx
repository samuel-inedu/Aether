"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="mx-auto max-w-2xl px-6 py-24" role="alert">
      <h1 className="font-display text-4xl tracking-tight">Something went wrong on our side.</h1>
      <p className="mt-4 text-ink-muted">
        It wasn&apos;t you. Try again; if it keeps happening, the reference below helps us find it.
      </p>
      {error.digest ? <p className="mt-2 font-mono text-sm text-ink-muted">Reference: {error.digest}</p> : null}
      <button
        type="button"
        onClick={reset}
        className="mt-8 rounded-md bg-accent px-4 py-2 font-medium text-accent-ink hover:opacity-90"
      >
        Try again
      </button>
    </main>
  );
}
