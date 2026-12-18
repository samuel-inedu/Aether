import { parse, type Font } from "opentype.js";
import catalog from "../fonts/catalog.json";

export type FontWeight = 400 | 700;

export interface CatalogFont {
  family: string;
  slug: string;
  weights: Record<string, string>; // weight -> relative path under fonts/
  licence: string;
  source: string;
}

export const FONT_CATALOG: CatalogFont[] = catalog.fonts as CatalogFont[];

/** Metrics source shared by every renderer target, so line breaks are identical everywhere. */
export interface FontLibrary {
  get(family: string, weight: number): Font;
}

export function fontKey(family: string, weight: number): string {
  return `${family}@${weight}`;
}

export function catalogEntry(family: string, weight: number): { path: string; entry: CatalogFont } {
  const entry = FONT_CATALOG.find((f) => f.family === family);
  const path = entry?.weights[String(weight)];
  if (!entry || !path) throw new Error(`font not in catalog: ${family} ${weight}`);
  return { path, entry };
}

export class MapFontLibrary implements FontLibrary {
  constructor(private readonly fonts: Map<string, Font>) {}
  get(family: string, weight: number): Font {
    const font = this.fonts.get(fontKey(family, weight));
    if (!font) throw new Error(`font not loaded: ${family} ${weight}`);
    return font;
  }
}

/** Browser loader: fetches TTFs from `baseUrl` (apps/web serves them at /fonts). */
export async function loadFontLibrary(
  needed: { family: string; weight: number }[],
  fetchBytes: (relativePath: string) => Promise<ArrayBuffer>,
): Promise<MapFontLibrary> {
  const fonts = new Map<string, Font>();
  for (const { family, weight } of needed) {
    const key = fontKey(family, weight);
    if (fonts.has(key)) continue;
    const { path } = catalogEntry(family, weight);
    fonts.set(key, parse(await fetchBytes(path)));
  }
  return new MapFontLibrary(fonts);
}

/** CSS @font-face rules so a browser (or a standalone SVG) uses exactly the catalog files. */
export function fontFaceCss(
  needed: { family: string; weight: number }[],
  urlFor: (relativePath: string) => string,
): string {
  const seen = new Set<string>();
  return needed
    .filter(({ family, weight }) => {
      const k = fontKey(family, weight);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map(({ family, weight }) => {
      const { path } = catalogEntry(family, weight);
      return `@font-face{font-family:"${family}";font-weight:${weight};font-style:normal;font-display:block;src:url("${urlFor(path)}") format("truetype");}`;
    })
    .join("\n");
}
