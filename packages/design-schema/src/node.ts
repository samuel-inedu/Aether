// Node-only helpers (filesystem font loading + PNG rasterisation). Not imported by the browser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse, type Font } from "opentype.js";
import { Resvg } from "@resvg/resvg-js";
import { FONT_CATALOG, MapFontLibrary, fontKey } from "./fonts";

export function loadNodeFontLibrary(fontsDir: string): MapFontLibrary {
  const fonts = new Map<string, Font>();
  for (const entry of FONT_CATALOG) {
    for (const [weight, path] of Object.entries(entry.weights)) {
      const buf = readFileSync(join(fontsDir, path));
      fonts.set(fontKey(entry.family, Number(weight)), parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)));
    }
  }
  return new MapFontLibrary(fonts);
}

export function allFontFiles(fontsDir: string): string[] {
  return FONT_CATALOG.flatMap((e) => Object.values(e.weights).map((p) => join(fontsDir, p)));
}

/** Rasterise with resvg using ONLY catalog fonts (no system fonts): deterministic across machines. */
export function rasterize(svg: string, fontsDir: string): Buffer {
  const resvg = new Resvg(svg, {
    font: { fontFiles: allFontFiles(fontsDir), loadSystemFonts: false, defaultFontFamily: "Inter" },
    fitTo: { mode: "original" },
    textRendering: 1,
    shapeRendering: 2,
  });
  return resvg.render().asPng();
}
