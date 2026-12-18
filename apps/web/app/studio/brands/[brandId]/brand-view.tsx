"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { VisualIdentityFields } from "@/features/brand-profile/brand-form";
import { Button, ErrorText, Field, Input } from "@/components/ui";
import { api, errorMessage, type Brand, type Profile, type Project, type VisualIdentity } from "@/lib/api-client/aether";

export function BrandView() {
  const { brandId } = useParams<{ brandId: string }>();
  const router = useRouter();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [editing, setEditing] = useState<VisualIdentity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([api.brand(brandId), api.profile(brandId), api.projects(brandId)])
      .then(([b, p, ps]) => {
        if (!active) return;
        setBrand(b);
        setProfile(p);
        setProjects(ps);
      })
      .catch((e: unknown) => active && setError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, [brandId]);

  async function saveProfile() {
    if (!editing) return;
    setBusy(true);
    setError(null);
    try {
      setProfile(await api.updateProfile(brandId, editing));
      setEditing(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function requestPost(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const project = await api.createProject(brandId, f.get("format") as Project["format"], {
        headline: String(f.get("headline")),
        body: String(f.get("body") || "") || undefined,
        call_to_action: String(f.get("cta") || "") || undefined,
      });
      await api.generate(project.id);
      router.push(`/studio/projects/${project.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  if (error && !brand) return <main className="p-8"><ErrorText>{error}</ErrorText></main>;
  if (!brand || !profile) return <p className="p-8 text-sm text-muted">Loading brand…</p>;
  const vi = profile.profile.visual_identity;

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-8 px-6 py-10 lg:grid-cols-[1fr_1fr]">
      <section aria-labelledby="profile-heading" className="flex flex-col gap-4">
        <Link href="/studio" className="text-sm text-muted">← Studio</Link>
        <h1 className="text-3xl font-semibold">{brand.name}</h1>
        <h2 id="profile-heading" className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-muted">
          Brand Profile <span data-testid="profile-version" className="rounded bg-line px-2 py-0.5 font-mono normal-case">v{profile.version}</span>
        </h2>
        <ul className="flex flex-wrap gap-3" aria-label="Colour tokens">
          {Object.entries(profile.tokens.colors).map(([token, hex]) => (
            <li key={token} className="flex items-center gap-2 text-xs">
              <span className="h-6 w-6 rounded border border-line" style={{ background: hex }} />
              <span className="font-mono">{token.replace("brand.", "")}</span>
              <span className="font-mono text-muted">{hex}</span>
            </li>
          ))}
        </ul>
        <ul className="text-sm" aria-label="Typography">
          {vi.typography.map((t) => (
            <li key={t.role}>
              <span className="text-muted">{t.role}:</span> {t.family} {t.weight === 700 ? "Bold" : "Regular"}
            </li>
          ))}
        </ul>
        {profile.warnings.map((w) => (
          <p key={w} role="status" className="text-sm text-amber-700">⚠ {w}</p>
        ))}
        {editing ? (
          <div role="group" aria-label="Profile correction" className="flex flex-col gap-3 rounded-xl border border-line p-4">
            <VisualIdentityFields value={editing} onChange={setEditing} />
            <div className="flex gap-2">
              <Button type="button" onClick={saveProfile} disabled={busy}>Save as new version</Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
            <p className="text-xs text-muted">Earlier versions are kept unchanged; existing designs keep the version they were made with.</p>
          </div>
        ) : (
          <Button type="button" variant="ghost" className="self-start" onClick={() => setEditing(vi)}>
            Correct profile
          </Button>
        )}
      </section>

      <section className="flex flex-col gap-6">
        <form onSubmit={requestPost} aria-label="Request social post" className="flex flex-col gap-4 rounded-xl border border-line p-6">
          <h2 className="text-lg font-semibold">New social post</h2>
          <Field label="Format">
            <select name="format" className="rounded-md border border-line bg-transparent px-2 py-2" defaultValue="square">
              <option value="square">Square 1080×1080</option>
              <option value="portrait">Portrait 1080×1350</option>
            </select>
          </Field>
          <Field label="Headline"><Input name="headline" required maxLength={140} /></Field>
          <Field label="Body (optional)"><Input name="body" maxLength={400} /></Field>
          <Field label="Call to action (optional)"><Input name="cta" maxLength={40} /></Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" disabled={busy}>Generate design</Button>
        </form>
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-widest text-muted">Designs</h2>
          {projects.length === 0 ? (
            <p className="text-sm text-muted">No designs yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {projects.map((p) => (
                <li key={p.id}>
                  <Link href={`/studio/projects/${p.id}`} className="flex justify-between rounded-lg border border-line px-3 py-2 text-sm hover:border-accent">
                    <span>{p.brief.message.headline}</span>
                    <span className="text-muted">{p.format} · {p.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
