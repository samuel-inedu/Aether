#!/usr/bin/env node
// Creates one confirmed test user per role (spec slice 0, criterion 14), locally or on staging.
// Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and SEED_PASSWORD in the environment.
// Refuses to run against anything that looks like production.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const password = process.env.SEED_PASSWORD;

if (!url || !secret || !password) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and SEED_PASSWORD (min 10 chars). See README.");
  process.exit(1);
}
if (password.length < 10) {
  console.error("SEED_PASSWORD must be at least 10 characters.");
  process.exit(1);
}
const local = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url);
if (!local && process.env.SEED_TARGET !== "staging") {
  console.error("Not a local URL. To seed staging, set SEED_TARGET=staging. Never seed production.");
  process.exit(1);
}

const ROLES = ["member", "builder", "client", "steward", "admin"];
const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(email) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email === email);
    if (hit || data.users.length < 200) return hit ?? null;
  }
  return null;
}

for (const role of ROLES) {
  const email = `${role}@seed.aether.test`;
  let user = await findUser(email);
  if (user) {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password });
    if (error) throw error;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: `Test ${role}`, is_adult: true },
    });
    if (error) throw error;
    user = data.user;
  }
  const { error } = await admin.from("profile").update({ role, is_adult: true }).eq("id", user.id);
  if (error) throw error;
  console.log(`✓ ${role.padEnd(8)} ${email}`);
}
console.log("Visitor needs no account: just browse signed out.");
