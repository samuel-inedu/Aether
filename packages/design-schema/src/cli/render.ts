// Export CLI used by the Python worker (ADR-0017):
//   node dist/render.mjs --format png|svg --fonts <dir> --in <input.json> --out <file>
// input.json = { document, tokens }. Prints a JSON report (renderer version, overflow ids) on stdout.
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { renderSvg, requiredFonts, RENDERER_VERSION } from "../render";
import { fontFaceCss } from "../fonts";
import { loadNodeFontLibrary, rasterize } from "../node";

const { values } = parseArgs({
  options: {
    format: { type: "string", default: "png" },
    fonts: { type: "string" },
    in: { type: "string" },
    out: { type: "string" },
  },
});
if (!values.fonts || !values.in || !values.out) {
  console.error("usage: render --format png|svg --fonts <dir> --in <input.json> --out <file>");
  process.exit(2);
}
const fontsDir = values.fonts;
const { document, tokens } = JSON.parse(readFileSync(values.in, "utf8"));
const fonts = loadNodeFontLibrary(fontsDir);

let report;
if (values.format === "png") {
  const result = renderSvg(document, tokens, fonts);
  writeFileSync(values.out, rasterize(result.svg, fontsDir));
  report = result;
} else if (values.format === "svg") {
  // Standalone SVG: embed the exact font files so it renders the same anywhere.
  const css = fontFaceCss(requiredFonts(document, tokens), (p) => {
    const b64 = readFileSync(`${fontsDir}/${p}`).toString("base64");
    return `data:font/ttf;base64,${b64}`;
  });
  report = renderSvg(document, tokens, fonts, { css });
  writeFileSync(values.out, report.svg);
} else {
  console.error(`unknown format ${values.format}`);
  process.exit(2);
}
process.stdout.write(
  JSON.stringify({ renderer: RENDERER_VERSION, format: values.format, overflow_ids: report.overflowIds }) + "\n",
);
