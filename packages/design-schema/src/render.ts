import type { DesignDocument, ImageElement, ShapeElement, TextElement } from "./generated";
import type { FontLibrary } from "./fonts";

export const RENDERER_VERSION = "aether-renderer/1";

/** Colour and font values resolved from one Brand Profile version (Team B owns resolution). */
export interface ResolvedTokens {
  colors: Record<string, string>; // "brand.primary" -> "#RRGGBB"
  fonts: Record<string, { family: string; weight: number }>; // "display" -> {...}
}

export interface LaidOutLine {
  text: string;
  x: number;
  baseline: number;
  width: number;
}

export interface TextLayout {
  id: string;
  family: string;
  weight: number;
  fontSize: number;
  lines: LaidOutLine[];
  overflow: boolean;
}

export interface RenderOptions {
  /** Extra CSS (e.g. @font-face rules) embedded in the SVG for standalone files. */
  css?: string;
  /** Required only when the document has image elements. Returns an href (data: URI or URL). */
  resolveImage?: (assetId: string) => string;
}

export interface RenderResult {
  svg: string;
  textLayouts: TextLayout[];
  overflowIds: string[];
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n = (v: number) => Number(v.toFixed(2)).toString();

function color(tokens: ResolvedTokens, token: string): string {
  const value = tokens.colors[token];
  if (!value) throw new Error(`unresolved colour token: ${token}`);
  // Values are written into SVG attributes, so accept only #RRGGBB (defence in depth: the API
  // already validates profiles against the contract).
  if (!/^#[0-9A-Fa-f]{6}$/.test(value)) throw new Error(`invalid colour for ${token}`);
  return value;
}

function fontFor(tokens: ResolvedTokens, role: string): { family: string; weight: number } {
  const f = tokens.fonts[role];
  if (!f) throw new Error(`unresolved font role: ${role}`);
  return f;
}

/** Every font a document needs, so callers can load metrics/@font-face before rendering. */
export function requiredFonts(doc: DesignDocument, tokens: ResolvedTokens) {
  const roles = new Set(
    doc.elements.filter((e): e is TextElement => e.type === "text").map((e) => e.font_role),
  );
  return [...roles].map((r) => fontFor(tokens, r));
}

function wrap(
  text: string,
  maxWidth: number,
  measure: (s: string) => number,
): { lines: string[]; fits: boolean } {
  const lines: string[] = [];
  let fits = true;
  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate) <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
      if (measure(current) > maxWidth) fits = false; // single word wider than the box
    }
    lines.push(current);
  }
  return { lines, fits };
}

export function layoutText(el: TextElement, tokens: ResolvedTokens, fonts: FontLibrary): TextLayout {
  const { family, weight } = fontFor(tokens, el.font_role);
  const font = fonts.get(family, weight);
  const text = el.text_case === "upper" ? el.text.toUpperCase() : el.text;
  const lineHeight = el.line_height ?? 1.2;
  const spacing = el.letter_spacing ?? 0;
  const minSize = Math.min(el.min_font_size ?? el.font_size, el.font_size);

  let size = el.font_size;
  let result: { lines: string[]; fits: boolean };
  const measureAt = (s: number) => (str: string) =>
    font.getAdvanceWidth(str, s, { kerning: true }) + spacing * Math.max(0, str.length - 1);
  for (;;) {
    result = wrap(text, el.width, measureAt(size));
    const fitsHeight = result.lines.length * size * lineHeight <= el.height + 0.01;
    if ((result.fits && fitsHeight) || size - 1 < minSize) break;
    size -= 1;
  }
  const measure = measureAt(size);
  const lineBox = size * lineHeight;
  const ascent = (font.ascender / font.unitsPerEm) * size;
  const descent = (-font.descender / font.unitsPerEm) * size;
  const total = result.lines.length * lineBox;
  const valign = el.vertical_align ?? "top";
  const top =
    valign === "middle" ? el.y + (el.height - total) / 2 : valign === "bottom" ? el.y + el.height - total : el.y;
  const overflow = !result.fits || total > el.height + 0.01;

  const lines = result.lines.map((line, i) => {
    const width = measure(line);
    const align = el.align ?? "left";
    const x = align === "center" ? el.x + (el.width - width) / 2 : align === "right" ? el.x + el.width - width : el.x;
    const baseline = top + i * lineBox + (lineBox - (ascent + descent)) / 2 + ascent;
    return { text: line, x, baseline, width };
  });
  return { id: el.id, family, weight, fontSize: size, lines, overflow };
}

function renderShape(el: ShapeElement, tokens: ResolvedTokens): string {
  const fill = color(tokens, el.fill_token);
  const opacity = el.opacity ?? 1;
  const common = `data-id="${esc(el.id)}" fill="${fill}"${opacity < 1 ? ` fill-opacity="${n(opacity)}"` : ""}`;
  if (el.shape === "ellipse") {
    return `<ellipse ${common} cx="${n(el.x + el.width / 2)}" cy="${n(el.y + el.height / 2)}" rx="${n(el.width / 2)}" ry="${n(el.height / 2)}"/>`;
  }
  const r = el.corner_radius ?? 0;
  return `<rect ${common} x="${n(el.x)}" y="${n(el.y)}" width="${n(el.width)}" height="${n(el.height)}"${r > 0 ? ` rx="${n(r)}"` : ""}/>`;
}

function renderText(el: TextElement, layout: TextLayout, tokens: ResolvedTokens): string {
  const fill = color(tokens, el.color_token);
  const spacing = el.letter_spacing ?? 0;
  const attrs =
    `font-family="${esc(layout.family)}" font-weight="${layout.weight}" font-size="${n(layout.fontSize)}" fill="${fill}"` +
    (spacing ? ` letter-spacing="${n(spacing)}"` : "");
  const lines = layout.lines
    .map((l) => `<text x="${n(l.x)}" y="${n(l.baseline)}" ${attrs} xml:space="preserve">${esc(l.text)}</text>`)
    .join("");
  return `<g data-id="${esc(el.id)}" data-role="text">${lines}</g>`;
}

function renderImage(el: ImageElement, opts: RenderOptions): string {
  if (!opts.resolveImage) throw new Error(`image element ${el.id} needs resolveImage`);
  const par = (el.fit ?? "cover") === "cover" ? "xMidYMid slice" : "xMidYMid meet";
  return `<image data-id="${esc(el.id)}" href="${esc(opts.resolveImage(el.asset_id))}" x="${n(el.x)}" y="${n(el.y)}" width="${n(el.width)}" height="${n(el.height)}" preserveAspectRatio="${par}"/>`;
}

/** The single renderer (ADR-0017): pure, deterministic, used by the editor and by export. */
export function renderSvg(
  doc: DesignDocument,
  tokens: ResolvedTokens,
  fonts: FontLibrary,
  opts: RenderOptions = {},
): RenderResult {
  const { width, height } = doc.canvas;
  const textLayouts: TextLayout[] = [];
  const body = doc.elements
    .map((el) => {
      if (el.type === "shape") return renderShape(el, tokens);
      if (el.type === "image") return renderImage(el, opts);
      const layout = layoutText(el, tokens, fonts);
      textLayouts.push(layout);
      return renderText(el, layout, tokens);
    })
    .join("");
  const style = opts.css ? `<style>${opts.css}</style>` : "";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" ` +
    `data-renderer="${RENDERER_VERSION}" data-document-id="${esc(doc.document_id)}">${style}${body}</svg>`;
  return { svg, textLayouts, overflowIds: textLayouts.filter((t) => t.overflow).map((t) => t.id) };
}
