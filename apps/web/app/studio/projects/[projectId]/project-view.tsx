"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { DesignDocument, ResolvedTokens } from "@aether/design-schema";
import { DesignCanvas } from "@/features/design-editor/design-canvas";
import { Button, ErrorText } from "@/components/ui";
import { api, errorMessage, pollUntil, proxied, type Export, type Project } from "@/lib/api-client/aether";

export function ProjectView() {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [exp, setExp] = useState<Export | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const waitForDocument = useCallback(async () => {
    const p = await pollUntil(
      () => api.project(projectId),
      (x) => x.document !== null || x.status === "failed",
    );
    setProject(p);
  }, [projectId]);

  useEffect(() => {
    api
      .project(projectId)
      .then((p) => {
        setProject(p);
        if (!p.document && p.status === "generating") return waitForDocument();
      })
      .catch((e: unknown) => setError(errorMessage(e)));
  }, [projectId, waitForDocument]);

  async function regenerate() {
    setError(null);
    try {
      await api.generate(projectId);
      setProject((p) => (p ? { ...p, status: "generating" } : p));
      const before = project?.document?.version ?? 0;
      const p = await pollUntil(
        () => api.project(projectId),
        (x) => (x.document?.version ?? 0) > before || x.status === "failed",
      );
      setProject(p);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function exportPng() {
    setExporting(true);
    setError(null);
    setExp(null);
    try {
      const queued = await api.exportProject(projectId, "png");
      const done = await pollUntil(() => api.getExport(queued.id), (x) => x.status !== "queued");
      if (done.status === "failed") throw new Error(done.job?.last_error ?? "export failed");
      setExp(done);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setExporting(false);
    }
  }

  if (error && !project) return <main className="p-8"><ErrorText>{error}</ErrorText></main>;
  if (!project) return <p className="p-8 text-sm text-muted">Loading design…</p>;
  const doc = project.document;

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-8 px-6 py-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="flex flex-col gap-3">
        <Link href={`/studio/brands/${project.brand_id}`} className="text-sm text-muted">← Brand</Link>
        <h1 className="text-2xl font-semibold">{project.brief.message.headline}</h1>
        {doc ? (
          <DesignCanvas
            document={doc.document as DesignDocument}
            tokens={doc.tokens as ResolvedTokens}
          />
        ) : project.status === "failed" ? (
          <ErrorText>Generation failed. Try again.</ErrorText>
        ) : (
          <p data-testid="generating" className="text-sm text-muted">The worker is composing your design…</p>
        )}
      </section>
      <aside className="flex flex-col gap-4 text-sm">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-muted">Status</dt><dd data-testid="project-status">{project.status}</dd>
          <dt className="text-muted">Format</dt><dd>{project.format}</dd>
          {doc && (
            <>
              <dt className="text-muted">Document</dt><dd>v{doc.version}</dd>
              <dt className="text-muted">Profile</dt><dd>v{String(doc.generation.profile_version)}</dd>
              <dt className="text-muted">Layout</dt><dd className="font-mono">{String(doc.generation.layout)}</dd>
              <dt className="text-muted">Seed</dt><dd className="font-mono">{String(doc.generation.seed)}</dd>
              <dt className="text-muted">Image model</dt><dd>none (image generation off)</dd>
            </>
          )}
        </dl>
        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={exportPng} disabled={!doc || exporting}>
            {exporting ? "Exporting…" : "Export PNG"}
          </Button>
          <Button type="button" variant="ghost" onClick={regenerate} disabled={project.status === "generating"}>
            Regenerate
          </Button>
        </div>
        {exp?.download_url && (
          <a data-testid="download-link" className="text-accent underline" href={proxied(exp.download_url)} download>
            Download PNG
          </a>
        )}
        <p className="text-xs text-muted">
          All text is real, editable text rendered with the brand&apos;s catalog fonts. The editor and
          the exported PNG use the same renderer.
        </p>
      </aside>
    </main>
  );
}
