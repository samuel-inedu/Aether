#!/usr/bin/env node
// Hard rule (spec 19): Aether never executes user-submitted code on its servers.
// This guard fails CI if app code reaches for process spawning or dynamic evaluation.
import fs from "node:fs";
import path from "node:path";

const roots = ["src", "supabase/functions"];
const exts = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const rules = [
  { name: "child_process", re: /\b(?:require\(|from\s+|import\(\s*)["'](?:node:)?child_process["']/ },
  { name: "vm", re: /\b(?:require\(|from\s+|import\(\s*)["'](?:node:)?vm["']/ },
  { name: "worker_threads", re: /\b(?:require\(|from\s+|import\(\s*)["'](?:node:)?worker_threads["']/ },
  { name: "eval()", re: /(?<![\w.])eval\s*\(/ },
  { name: "new Function()", re: /\bnew\s+Function\s*\(/ },
  { name: "string timer", re: /\bset(?:Timeout|Interval)\s*\(\s*["'`]/ },
];

function* walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules") yield* walk(full);
    } else if (exts.has(path.extname(entry.name)) && !/\.(test|spec)\.[jt]sx?$/.test(entry.name)) {
      yield full;
    }
  }
}

// Drop comments so documentation that names a banned API doesn't trip the guard.
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

const hits = [];
for (const root of roots) {
  for (const file of walk(root)) {
    const lines = stripComments(fs.readFileSync(file, "utf8")).split("\n");
    lines.forEach((line, i) => {
      for (const { name, re } of rules) if (re.test(line)) hits.push(`${file}:${i + 1}  ${name}`);
    });
  }
}

if (hits.length) {
  console.error("No-execution guard failed. App code must not spawn processes or evaluate strings:\n");
  for (const h of hits) console.error(`  ${h}`);
  process.exit(1);
}
console.log("No-execution guard: clean.");
