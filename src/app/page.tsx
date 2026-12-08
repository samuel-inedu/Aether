export default function HomePage() {
  return (
    <main id="main" className="mx-auto grid max-w-5xl gap-12 px-6 py-24 md:grid-cols-[1fr_16rem]">
      <section>
        <h1 className="font-display text-5xl leading-tight tracking-tight md:text-6xl">
          Where AI-powered work earns trust.
        </h1>
        <p className="mt-6 max-w-[68ch] text-lg text-ink-muted">
          Show the work, the decisions behind it and proof that it holds up. Get hired for it.
        </p>
      </section>
      <aside className="border-l border-line pl-6 font-mono text-sm text-ink-muted" aria-label="Status">
        <p>Building in the open.</p>
        <p className="mt-2">Phase 1, slice 0.</p>
      </aside>
    </main>
  );
}
