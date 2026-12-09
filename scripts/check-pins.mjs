#!/usr/bin/env node
// Money/safety rule: every dependency is pinned to an exact version and a lockfile exists.
import fs from "node:fs";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const exact = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const bad = [];

for (const field of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
  for (const [name, version] of Object.entries(pkg[field] ?? {})) {
    if (!exact.test(version)) bad.push(`${field}: ${name}@${version}`);
  }
}

if (!fs.existsSync("package-lock.json")) bad.push("package-lock.json is missing");

if (bad.length) {
  console.error("Unpinned or missing:\n" + bad.map((b) => `  ${b}`).join("\n"));
  process.exit(1);
}
console.log("All dependencies pinned; lockfile present.");
