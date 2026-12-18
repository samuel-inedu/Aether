// Copies the catalog fonts (OFL-1.1, packages/design-schema/fonts) into public/fonts so the
// editor loads exactly the same files the export renderer uses. No remote font CDNs.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "../../../packages/design-schema/fonts");
const dest = resolve(here, "../public/fonts");
rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });
console.log(`fonts copied to ${dest}`);
