import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { renderSvg, layoutText, type ResolvedTokens } from "./render";
import { loadNodeFontLibrary, rasterize } from "./node";
import type { DesignDocument, TextElement } from "./generated";

const FONTS = fileURLToPath(new URL("../fonts", import.meta.url));
const fonts = loadNodeFontLibrary(FONTS);
const tokens: ResolvedTokens = {
  colors: { "brand.background": "#F4EFE6", "brand.primary": "#1F3A5F", "brand.text": "#111111" },
  fonts: { display: { family: "Fraunces", weight: 700 }, body: { family: "Inter", weight: 400 } },
};
const headline: TextElement = {
  id: "headline", type: "text", text: "A calm new ritual for busy mornings",
  x: 80, y: 120, width: 600, height: 300, font_role: "display", color_token: "brand.text",
  font_size: 120, min_font_size: 40, line_height: 1.1,
};
const doc: DesignDocument = {
  schema_version: 1, document_id: "00000000-0000-0000-0000-000000000001",
  brand_id: "00000000-0000-0000-0000-000000000002", brand_profile_version: 1,
  canvas: { width: 800, height: 600, unit: "px" },
  elements: [
    { id: "bg", type: "shape", shape: "rectangle", x: 0, y: 0, width: 800, height: 600, fill_token: "brand.background" },
    { id: "bar", type: "shape", shape: "rectangle", x: 80, y: 80, width: 120, height: 12, fill_token: "brand.primary" },
    headline,
  ],
};

describe("layoutText", () => {
  it("shrinks to fit and wraps within the box", () => {
    const l = layoutText(headline, tokens, fonts);
    expect(l.overflow).toBe(false);
    expect(l.fontSize).toBeLessThan(120);
    expect(l.fontSize).toBeGreaterThanOrEqual(40);
    expect(l.lines.length).toBeGreaterThan(1);
    for (const line of l.lines) expect(line.width).toBeLessThanOrEqual(600);
    expect(l.lines.map((x) => x.text).join(" ")).toBe(headline.text);
  });

  it("flags overflow instead of hiding text", () => {
    const l = layoutText({ ...headline, height: 20, min_font_size: 60 }, tokens, fonts);
    expect(l.overflow).toBe(true);
    expect(l.lines.map((x) => x.text).join(" ")).toBe(headline.text);
  });

  it("respects explicit line breaks and upper case", () => {
    const l = layoutText({ ...headline, text: "one\ntwo", text_case: "upper", font_size: 40 }, tokens, fonts);
    expect(l.lines.map((x) => x.text)).toEqual(["ONE", "TWO"]);
  });
});

describe("renderSvg", () => {
  it("is deterministic and emits real text, not paths", () => {
    const a = renderSvg(doc, tokens, fonts).svg;
    expect(a).toBe(renderSvg(doc, tokens, fonts).svg);
    expect(a).toContain(">A calm new</text>");
    expect(a).toContain('font-family="Fraunces"');
    expect(a).toContain('fill="#1F3A5F"');
  });

  it("fails loudly on unresolved tokens", () => {
    expect(() => renderSvg(doc, { ...tokens, colors: {} }, fonts)).toThrow(/unresolved colour token/);
  });

  it("rejects colour values that are not #RRGGBB", () => {
    const bad = { ...tokens, colors: { ...tokens.colors, "brand.background": '#fff" onload="x' } };
    expect(() => renderSvg(doc, bad, fonts)).toThrow(/invalid colour/);
  });

  it("escapes text content", () => {
    const d = { ...doc, elements: [{ ...headline, text: "<b>&\"x\"" }] };
    expect(renderSvg(d, tokens, fonts).svg).toContain("&lt;b&gt;&amp;&quot;x&quot;");
  });
});

describe("rasterize", () => {
  it("produces a PNG of the canvas size with text actually drawn", () => {
    const png = PNG.sync.read(rasterize(renderSvg(doc, tokens, fonts).svg, FONTS));
    expect([png.width, png.height]).toEqual([800, 600]);
    const layout = layoutText(headline, tokens, fonts);
    // Count dark pixels inside the headline's first line box: proves the catalog font rendered.
    const l0 = layout.lines[0];
    let dark = 0;
    for (let y = Math.floor(l0.baseline - layout.fontSize * 0.7); y < l0.baseline; y++) {
      for (let x = Math.floor(l0.x); x < l0.x + l0.width; x++) {
        const i = (y * png.width + x) * 4;
        if (png.data[i] < 80 && png.data[i + 1] < 80 && png.data[i + 2] < 80) dark++;
      }
    }
    expect(dark).toBeGreaterThan(500);
  });
});
