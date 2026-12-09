// Test harness: impersonates API roles inside a transaction that always rolls back.
import postgres from "postgres";
import { randomUUID } from "node:crypto";

export const DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

export const sql = postgres(DATABASE_URL, { max: 1, onnotice: () => {} });

export type Tx = postgres.TransactionSql;
type Who = { kind: "visitor" } | { kind: "user"; id: string };

class Rollback extends Error {}

/** Runs `fn` in a transaction and rolls it back, whatever happens. */
export async function inRollback(fn: (tx: Tx) => Promise<void>): Promise<void> {
  try {
    await sql.begin(async (tx) => {
      await fn(tx);
      throw new Rollback();
    });
  } catch (err) {
    if (!(err instanceof Rollback)) throw err;
  }
}

/** Switches the transaction to a visitor (anon) or a signed-in user (authenticated). */
export async function actAs(tx: Tx, who: Who): Promise<void> {
  await tx`reset role`;
  if (who.kind === "visitor") {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({ role: "anon" })}, true)`;
    await tx`set local role anon`;
  } else {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: who.id, role: "authenticated" })}, true)`;
    await tx`set local role authenticated`;
  }
}

/** Back to the superuser for setup. */
export async function asAdmin(tx: Tx): Promise<void> {
  await tx`reset role`;
}

/** Creates an auth user (the trigger makes its profile). Run as admin. */
export async function createUser(tx: Tx, meta: Record<string, unknown> = { is_adult: true }): Promise<string> {
  const id = randomUUID();
  await tx`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.local`}, ${tx.json(meta as postgres.JSONValue)}, now(), now())`;
  return id;
}

export const sha = (s: string) => s.padEnd(64, "0").replace(/[^a-f0-9]/g, "a").slice(0, 64);

/** Expects the statement to fail (RLS or grant), inside a savepoint so the tx survives. */
export async function expectDenied(tx: Tx, run: (sp: Tx) => Promise<unknown>): Promise<void> {
  let failed = false;
  try {
    await tx.savepoint(async (sp) => {
      await run(sp as unknown as Tx);
    });
  } catch {
    failed = true;
  }
  if (!failed) throw new Error("Expected the statement to be denied, but it succeeded");
}
