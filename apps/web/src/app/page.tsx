import { SystemStatus } from "@/components/system-status";

const JOURNEY = [
  "Brand setup",
  "Adaptive interview",
  "Visual discovery",
  "Brand Profile",
  "Design Brief",
  "Editable composition",
  "Evaluation & feedback",
  "Export",
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-6 py-16">
      <header className="flex flex-col gap-4">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">AETHER</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Brand intelligence that learns how your brand looks.
        </h1>
        <p className="max-w-2xl text-lg text-muted">
          A local-first platform that interviews you about your business, learns your visual
          preferences and produces consistent, editable brand designs.
        </p>
      </header>

      <SystemStatus />

      <section aria-labelledby="journey-heading" className="flex flex-col gap-4">
        <h2 id="journey-heading" className="text-sm font-medium uppercase tracking-widest text-muted">
          MVP journey · coming in Milestone 2+
        </h2>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {JOURNEY.map((step, i) => (
            <li key={step} className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
              <span className="font-mono text-xs">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-1">{step}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
