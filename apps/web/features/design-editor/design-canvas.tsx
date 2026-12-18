"use client";

// Editor view of a design document. Uses the SAME renderer as export (ADR-0017): renderSvg with
// opentype.js metrics from the same catalog TTFs, so line breaks match the exported PNG.
import { useEffect, useState } from "react";
import {
  fontFaceCss,
  loadFontLibrary,
  renderSvg,
  requiredFonts,
  type DesignDocument,
  type ResolvedTokens,
} from "@aether/design-schema";

const fontUrl = (path: string) => `/fonts/${path}`;

type State =
  | { kind: "loading" }
  | { kind: "ready"; svg: string; overflowIds: string[] }
  | { kind: "error"; message: string };

export function DesignCanvas({
  document,
  tokens,
  maxWidth = 540,
}: {
  document: DesignDocument;
  tokens: ResolvedTokens;
  maxWidth?: number;
}) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    (async () => {
      const needed = requiredFonts(document, tokens);
      const fonts = await loadFontLibrary(needed, async (p) => {
        const res = await fetch(fontUrl(p));
        if (!res.ok) throw new Error(`font ${p} failed to load (HTTP ${res.status})`);
        return res.arrayBuffer();
      });
      const css = fontFaceCss(needed, fontUrl);
      // Make sure the browser has the faces before showing text, so nothing reflows.
      if (typeof window !== "undefined" && "fonts" in window.document) {
        const style = window.document.createElement("style");
        style.dataset.aetherFonts = "1";
        style.textContent = css;
        window.document.head.appendChild(style);
        await Promise.all(
          needed.map((f) => window.document.fonts.load(`${f.weight} 16px "${f.family}"`)),
        );
      }
      const out = renderSvg(document, tokens, fonts);
      if (active) setState({ kind: "ready", svg: out.svg, overflowIds: out.overflowIds });
    })().catch((e: unknown) => {
      if (active) setState({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    });
    return () => {
      active = false;
    };
  }, [document, tokens]);

  const { width, height } = document.canvas;
  if (state.kind === "error") {
    return (
      <p role="alert" className="text-sm text-red-600">
        Could not render the design: {state.message}
      </p>
    );
  }
  return (
    <figure className="flex flex-col gap-2">
      <div
        data-testid="design-canvas"
        data-state={state.kind}
        className="overflow-hidden rounded-lg border border-line shadow-sm"
        style={{ width: "100%", maxWidth, aspectRatio: `${width} / ${height}` }}
      >
        {state.kind === "ready" ? (
          // renderSvg escapes all text and accepts only #RRGGBB colours, so this markup carries
          // no user-controlled tags or attributes.
          <div
            className="[&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: state.svg }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            Loading fonts…
          </div>
        )}
      </div>
      {state.kind === "ready" && state.overflowIds.length > 0 && (
        <figcaption role="status" className="text-sm text-amber-700">
          Some text does not fit its box: {state.overflowIds.join(", ")}. Shorten the copy.
        </figcaption>
      )}
    </figure>
  );
}
