#!/usr/bin/env node
// Prints app env vars for the local Supabase stack (npm run db:start), as NAME=value lines.
// CI appends them to $GITHUB_ENV; locally: node scripts/local-env.mjs > .env.local
// Local keys are the CLI's public development defaults, not secrets.
import { execFileSync } from "node:child_process";

const raw = execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", ["exec", "--", "supabase", "status", "-o", "env"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});

const status = {};
for (const line of raw.split(/\r?\n/)) {
  const m = /^([A-Z_]+)="?(.*?)"?$/.exec(line.trim());
  if (m) status[m[1]] = m[2];
}

const pick = (...names) => names.map((n) => status[n]).find(Boolean);
const out = {
  NEXT_PUBLIC_SUPABASE_URL: pick("API_URL"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pick("PUBLISHABLE_KEY", "ANON_KEY"),
  SUPABASE_SECRET_KEY: pick("SECRET_KEY", "SERVICE_ROLE_KEY"),
  DATABASE_URL: pick("DB_URL"),
  MAIL_CATCHER_URL: pick("MAILPIT_URL", "INBUCKET_URL"),
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  // Cloudflare's documented always-pass Turnstile test keys.
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
  TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
};

const missing = Object.entries(out).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
  console.error(`Local Supabase isn't running or didn't report: ${missing.join(", ")}. Run: npm run db:start`);
  process.exit(1);
}
for (const [k, v] of Object.entries(out)) console.log(`${k}=${v}`);
