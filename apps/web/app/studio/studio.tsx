"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CreateBrandForm } from "@/features/brand-profile/brand-form";
import { Button, ErrorText, Input } from "@/components/ui";
import { api, errorMessage, type Brand, type Workspace } from "@/lib/api-client/aether";

export function Studio() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Workspace[] | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [error, setError] = useState<string | null>(null);

  const applyWorkspaces = useCallback((ws: Workspace[]) => {
    setWorkspaces(ws);
    setActive((cur) => cur ?? ws[0]?.id ?? null);
  }, []);

  useEffect(() => {
    api
      .workspaces()
      .then(applyWorkspaces)
      .catch((e: unknown) => setError(errorMessage(e)));
  }, [applyWorkspaces]);

  useEffect(() => {
    if (!active) return;
    api.brands(active).then(setBrands).catch((e: unknown) => setError(errorMessage(e)));
  }, [active]);

  async function createWorkspace(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      const ws = await api.createWorkspace(String(new FormData(form).get("name")));
      form.reset();
      setActive(ws.id);
      applyWorkspaces(await api.workspaces());
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (workspaces === null) return <p className="p-8 text-sm text-muted">Loading…</p>;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <ErrorText>{error}</ErrorText>
      {workspaces.length === 0 ? (
        <section className="flex flex-col gap-4">
          <h1 className="text-2xl font-semibold">Create your first workspace</h1>
          <form onSubmit={createWorkspace} aria-label="Create workspace" className="flex gap-2">
            <Input name="name" aria-label="Workspace name" placeholder="e.g. My studio" required />
            <Button type="submit">Create workspace</Button>
          </form>
        </section>
      ) : (
        <>
          <header className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">Workspace</h1>
            <select
              aria-label="Workspace"
              className="rounded-md border border-line bg-transparent px-2 py-1"
              value={active ?? ""}
              onChange={(e) => setActive(e.target.value)}
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <form onSubmit={createWorkspace} aria-label="Add workspace" className="ml-auto flex gap-2">
              <Input name="name" aria-label="New workspace name" placeholder="New workspace" required />
              <Button type="submit" variant="ghost">
                Add
              </Button>
            </form>
          </header>
          <section aria-labelledby="brands-heading" className="flex flex-col gap-3">
            <h2 id="brands-heading" className="text-sm font-medium uppercase tracking-widest text-muted">
              Brands
            </h2>
            {brands.length === 0 ? (
              <p className="text-sm text-muted">No brands yet.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-3">
                {brands.map((b) => (
                  <li key={b.id}>
                    <Link href={`/studio/brands/${b.id}`} className="block rounded-xl border border-line p-4 hover:border-accent">
                      <p className="font-medium">{b.name}</p>
                      <p className="text-xs text-muted">Profile v{b.profile_version ?? "—"}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {active && <CreateBrandForm workspaceId={active} onCreated={(id) => router.push(`/studio/brands/${id}`)} />}
        </>
      )}
    </main>
  );
}
