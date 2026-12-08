#!/usr/bin/env node
// Fails if any design-token pair in src/app/globals.css misses WCAG AA contrast,
// in light or dark mode. Text pairs need 4.5:1; non-text UI (borders, focus) needs 3:1.
import fs from "node:fs";

const css = fs.readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

function tokens(block) {
  const out = {};
  for (const m of block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)) out[m[1]] = m[2];
  return out;
}

const lightBlock = css.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? "";
const darkBlock = css.match(/prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([\s\S]*?)\}/)?.[1] ?? "";
const modes = { light: tokens(lightBlock), dark: tokens(darkBlock) };

const pairs = [
  ["ink", "bg", 4.5],
  ["ink", "surface", 4.5],
  ["ink-muted", "bg", 4.5],
  ["ink-muted", "surface", 4.5],
  ["accent", "bg", 4.5],
  ["accent-ink", "accent", 4.5],
  ["ember", "bg", 4.5],
  ["border-strong", "bg", 3],
  ["focus", "bg", 3],
];

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

let failed = 0;
for (const [mode, t] of Object.entries(modes)) {
  for (const [fg, bg, min] of pairs) {
    if (!t[fg] || !t[bg]) {
      console.error(`✗ ${mode}: token --${!t[fg] ? fg : bg} is missing`);
      failed++;
      continue;
    }
    const r = ratio(t[fg], t[bg]);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`${ok ? "✓" : "✗"} ${mode}: ${fg} on ${bg} = ${r.toFixed(2)} (needs ${min})`);
  }
}

if (failed) {
  console.error(`\n${failed} contrast check(s) failed.`);
  process.exit(1);
}
console.log("\nAll contrast checks pass.");
