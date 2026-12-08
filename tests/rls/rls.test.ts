import { afterAll, describe, expect, it } from "vitest";
import { actAs, asAdmin, createUser, expectDenied, inRollback, sha, sql, type Tx } from "./db";

afterAll(async () => {
  await sql.end();
});

/** owner with one private artifact (v1 + claim + contribution + evaluation), plus another member. */
async function world(tx: Tx) {
  await asAdmin(tx);
  const owner = await createUser(tx);
  const other = await createUser(tx);
  const [skill] = await tx`insert into public.skill (slug, name) values ('rls-test', 'RLS test') returning id`;
  await actAs(tx, { kind: "user", id: owner });
  const [artifact] = await tx`insert into public.artifact (owner_id, title) values (${owner}, 'Private work') returning id`;
  const [v1] = await tx`
    insert into public.artifact_version (artifact_id, version_no, content_hash, source)
    values (${artifact!.id}, 0, ${sha("v1")}, 'text') returning id, version_no`;
  await tx`insert into public.evidence_claim (artifact_id, skill_id, capability) values (${artifact!.id}, ${skill!.id}, 'Fixed RLS')`;
  await tx`insert into public.contribution (artifact_version_id, contributor_id, role) values (${v1!.id}, ${owner}, 'author')`;
  await asAdmin(tx);
  const [evaluation] = await tx`
    insert into public.evaluation (artifact_id, artifact_version_id, method, rubric_version, evaluator_type)
    values (${artifact!.id}, ${v1!.id}, 'static', 'v0', 'rules') returning id`;
  await tx`insert into public.evaluation_result (evaluation_id, criterion, result) values (${evaluation!.id}, 'no-secrets', 'pass')`;
  return { owner, other, artifactId: artifact!.id as string, v1, evaluationId: evaluation!.id as string };
}

const VISIBLE_TABLES = ["artifact", "artifact_version", "evidence_claim", "contribution", "evaluation", "evaluation_result"] as const;

async function counts(tx: Tx) {
  const out: Record<string, number> = {};
  for (const t of VISIBLE_TABLES) {
    const [row] = await tx`select count(*)::int as n from ${tx("public." + t)}`;
    out[t] = row!.n as number;
  }
  return out;
}

describe("schema guard", () => {
  it("every table in public has RLS enabled", async () => {
    const rows = await sql`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity`;
    expect(rows.map((r) => r.relname)).toEqual([]);
  });
});

describe("private evidence", () => {
  it("owner reads all of it; another member and a visitor read none", async () => {
    await inRollback(async (tx) => {
      const w = await world(tx);
      await actAs(tx, { kind: "user", id: w.owner });
      expect(await counts(tx)).toEqual({ artifact: 1, artifact_version: 1, evidence_claim: 1, contribution: 1, evaluation: 1, evaluation_result: 1 });
      for (const who of [{ kind: "user", id: w.other } as const, { kind: "visitor" } as const]) {
        await actAs(tx, who);
        expect(Object.values(await counts(tx)).every((n) => n === 0)).toBe(true);
      }
    });
  });

  it("another member can't write to someone else's artifact", async () => {
    await inRollback(async (tx) => {
      const w = await world(tx);
      await actAs(tx, { kind: "user", id: w.other });
      await expectDenied(tx, (sp) => sp`insert into public.artifact (owner_id, title) values (${w.owner}, 'forged')`);
      await expectDenied(tx, (sp) =>
        sp`insert into public.artifact_version (artifact_id, version_no, content_hash, source) values (${w.artifactId}, 0, ${sha("x")}, 'text')`,
      );
      await expectDenied(tx, (sp) => sp`insert into public.evidence_claim (artifact_id, capability) values (${w.artifactId}, 'forged')`);
      const upd = await tx`update public.artifact set title = 'hijacked' where id = ${w.artifactId} returning id`;
      expect(upd.length).toBe(0);
      const del = await tx`delete from public.artifact where id = ${w.artifactId} returning id`;
      expect(del.length).toBe(0);
    });
  });

  it("nobody but the system writes evaluations, not even the owner", async () => {
    await inRollback(async (tx) => {
      const w = await world(tx);
      await actAs(tx, { kind: "user", id: w.owner });
      await expectDenied(tx, (sp) =>
        sp`insert into public.evaluation (artifact_id, artifact_version_id, method, rubric_version, evaluator_type) values (${w.artifactId}, ${w.v1!.id}, 'self', 'v0', 'human')`,
      );
      await expectDenied(tx, (sp) => sp`update public.evaluation_result set result = 'pass' where evaluation_id = ${w.evaluationId}`);
      await expectDenied(tx, (sp) => sp`update public.artifact_version set content_hash = ${sha("tampered")} where id = ${w.v1!.id}`);
    });
  });
});

describe("consent", () => {
  it("public grant opens rows to everyone; revoking hides them immediately", async () => {
    await inRollback(async (tx) => {
      const w = await world(tx);
      await actAs(tx, { kind: "user", id: w.owner });
      const [grant] = await tx`insert into public.consent_grant (artifact_id, visibility) values (${w.artifactId}, 'public') returning id`;

      for (const who of [{ kind: "user", id: w.other } as const, { kind: "visitor" } as const]) {
        await actAs(tx, who);
        expect((await counts(tx)).artifact).toBe(1);
        expect((await counts(tx)).evaluation_result).toBe(1);
      }

      await actAs(tx, { kind: "user", id: w.owner });
      await tx`update public.consent_grant set revoked_at = now() where id = ${grant!.id}`;
      await actAs(tx, { kind: "visitor" });
      expect(Object.values(await counts(tx)).every((n) => n === 0)).toBe(true);

      // Revocation is one-way.
      await actAs(tx, { kind: "user", id: w.owner });
      await expectDenied(tx, (sp) => sp`update public.consent_grant set revoked_at = null where id = ${grant!.id}`);
    });
  });

  it("client_only reaches the named client and nobody else; sanitized_public opens no raw rows", async () => {
    await inRollback(async (tx) => {
      const w = await world(tx);
      await asAdmin(tx);
      const stranger = await createUser(tx);
      await actAs(tx, { kind: "user", id: w.owner });
      await tx`insert into public.consent_grant (artifact_id, visibility, audience_id) values (${w.artifactId}, 'client_only', ${w.other})`;
      await tx`insert into public.consent_grant (artifact_id, visibility) values (${w.artifactId}, 'sanitized_public')`;

      await actAs(tx, { kind: "user", id: w.other });
      expect((await counts(tx)).artifact).toBe(1);
      await actAs(tx, { kind: "user", id: stranger });
      expect((await counts(tx)).artifact).toBe(0);
      await actAs(tx, { kind: "visitor" });
      expect((await counts(tx)).artifact).toBe(0);
    });
  });

  it("only the owner can grant consent, and grants can't be deleted", async () => {
    await inRollback(async (tx) => {
      const w = await world(tx);
      await actAs(tx, { kind: "user", id: w.other });
      await expectDenied(tx, (sp) => sp`insert into public.consent_grant (artifact_id, visibility) values (${w.artifactId}, 'public')`);
      await actAs(tx, { kind: "user", id: w.owner });
      const [g] = await tx`insert into public.consent_grant (artifact_id, visibility) values (${w.artifactId}, 'public') returning id`;
      await expectDenied(tx, (sp) => sp`delete from public.consent_grant where id = ${g!.id}`);
      await expectDenied(tx, (sp) => sp`update public.consent_grant set visibility = 'private' where id = ${g!.id}`);
    });
  });
});

describe("versions", () => {
  it("a new version numbers itself and marks earlier evaluations historical", async () => {
    await inRollback(async (tx) => {
      const w = await world(tx);
      expect(w.v1!.version_no).toBe(1);
      await actAs(tx, { kind: "user", id: w.owner });
      const [v2] = await tx`
        insert into public.artifact_version (artifact_id, version_no, content_hash, source)
        values (${w.artifactId}, 0, ${sha("v2")}, 'text') returning version_no`;
      expect(v2!.version_no).toBe(2);
      const [e] = await tx`select is_historical from public.evaluation where id = ${w.evaluationId}`;
      expect(e!.is_historical).toBe(true);
    });
  });
});

describe("profile", () => {
  it("is created on sign-up with the 18+ answer, readable only by its owner", async () => {
    await inRollback(async (tx) => {
      await asAdmin(tx);
      const adult = await createUser(tx, { is_adult: true, display_name: "Ada" });
      const unconfirmed = await createUser(tx, {});
      const [p] = await tx`select is_adult, adult_confirmed_at, display_name, role from public.profile where id = ${adult}`;
      expect(p).toMatchObject({ is_adult: true, display_name: "Ada", role: "member" });
      expect(p!.adult_confirmed_at).not.toBeNull();
      const [q] = await tx`select is_adult from public.profile where id = ${unconfirmed}`;
      expect(q!.is_adult).toBe(false);

      await actAs(tx, { kind: "user", id: unconfirmed });
      expect((await tx`select id from public.profile`).map((r) => r.id)).toEqual([unconfirmed]);
      await actAs(tx, { kind: "visitor" });
      expect((await tx`select id from public.profile`).length).toBe(0);
    });
  });

  it("users can edit their name and confirm 18+, but not change their role", async () => {
    await inRollback(async (tx) => {
      await asAdmin(tx);
      const id = await createUser(tx, {});
      await actAs(tx, { kind: "user", id });
      await tx`update public.profile set display_name = 'New', is_adult = true where id = ${id}`;
      await expectDenied(tx, (sp) => sp`update public.profile set role = 'admin' where id = ${id}`);
      await tx`update public.profile set is_adult = false where id = ${id}`;
      const [p] = await tx`select display_name, is_adult, role from public.profile where id = ${id}`;
      expect(p).toMatchObject({ display_name: "New", is_adult: true, role: "member" });
    });
  });

  it("rejects an unknown time zone", async () => {
    await inRollback(async (tx) => {
      await asAdmin(tx);
      const id = await createUser(tx);
      await actAs(tx, { kind: "user", id });
      await expectDenied(tx, (sp) => sp`update public.profile set time_zone = 'Mars/Olympus' where id = ${id}`);
      await tx`update public.profile set time_zone = 'Africa/Lagos' where id = ${id}`;
    });
  });
});

describe("events", () => {
  it("sign-up fires a signup event", async () => {
    await inRollback(async (tx) => {
      await asAdmin(tx);
      const id = await createUser(tx);
      const rows = await tx`select name from public.event where actor_id = ${id}`;
      expect(rows.map((r) => r.name)).toEqual(["signup"]);
    });
  });

  it("users insert their own events only and can read none", async () => {
    await inRollback(async (tx) => {
      await asAdmin(tx);
      const me = await createUser(tx);
      const them = await createUser(tx);
      await actAs(tx, { kind: "user", id: me });
      await tx`insert into public.event (name, actor_id) values ('check_run', ${me})`;
      await expectDenied(tx, (sp) => sp`insert into public.event (name, actor_id) values ('check_run', ${them})`);
      await expectDenied(tx, (sp) => sp`select * from public.event`);
      await actAs(tx, { kind: "visitor" });
      await expectDenied(tx, (sp) => sp`insert into public.event (name) values ('signup')`);
    });
  });

  it("ai_call needs integer cost_minor and an ISO currency", async () => {
    await inRollback(async (tx) => {
      await asAdmin(tx);
      const me = await createUser(tx);
      await actAs(tx, { kind: "user", id: me });
      await expectDenied(tx, (sp) => sp`insert into public.event (name, actor_id, properties) values ('ai_call', ${me}, ${sp.json({ cost_minor: 1.5, currency: "USD" })})`);
      await expectDenied(tx, (sp) => sp`insert into public.event (name, actor_id, properties) values ('ai_call', ${me}, ${sp.json({ cost_minor: 2 })})`);
      await tx`insert into public.event (name, actor_id, properties) values ('ai_call', ${me}, ${tx.json({ cost_minor: 2, currency: "USD" })})`;
    });
  });
});

describe("system tables", () => {
  it("job and skill writes are closed to API roles", async () => {
    await inRollback(async (tx) => {
      await asAdmin(tx);
      const me = await createUser(tx);
      await actAs(tx, { kind: "user", id: me });
      await expectDenied(tx, (sp) => sp`select * from public.job`);
      await expectDenied(tx, (sp) => sp`insert into public.job (kind) values ('x')`);
      await expectDenied(tx, (sp) => sp`insert into public.skill (slug, name) values ('x', 'x')`);
      await actAs(tx, { kind: "visitor" });
      await tx`select * from public.skill`;
    });
  });
});
