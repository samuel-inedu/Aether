"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button, ErrorText, Field, Input } from "@/components/ui";
import { api, errorMessage, type FontOption, type VisualIdentity } from "@/lib/api-client/aether";

export const DEFAULT_IDENTITY: VisualIdentity = {
  color_roles: { primary: "#3E6B5C", background: "#F7F3EE", text: "#1E2622", accents: [] },
  typography: [
    { role: "display", family: "Fraunces", weight: 700 },
    { role: "body", family: "Inter", weight: 400 },
  ],
};

const COLOR_FIELDS = [
  ["primary", "Primary colour"],
  ["background", "Background colour"],
  ["text", "Text colour"],
] as const;

/** Manual visual identity entry (M0): colours by role + fonts from the open-licence catalog. */
export function VisualIdentityFields({
  value,
  onChange,
}: {
  value: VisualIdentity;
  onChange: (v: VisualIdentity) => void;
}) {
  const [fonts, setFonts] = useState<FontOption[]>([]);
  useEffect(() => {
    api.fonts().then(setFonts).catch(() => setFonts([]));
  }, []);

  const setColor = (role: string, hex: string) =>
    onChange({ ...value, color_roles: { ...value.color_roles, [role]: hex } });
  const typo = (role: "display" | "body") =>
    value.typography.find((t) => t.role === role) ?? { role, family: "Inter", weight: 400 };
  const setTypo = (role: "display" | "body", family: string, weight: number) =>
    onChange({
      ...value,
      typography: [
        ...value.typography.filter((t) => t.role !== role),
        { role, family, weight },
      ].sort((a) => (a.role === "display" ? -1 : 1)),
    });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {COLOR_FIELDS.map(([role, label]) => (
        <Field key={role} label={label} hint="Hex, e.g. #1D4ED8">
          <span className="flex items-center gap-2">
            <input
              type="color"
              aria-label={`${label} picker`}
              value={value.color_roles[role]}
              onChange={(e) => setColor(role, e.target.value.toUpperCase())}
              className="h-9 w-12 rounded border border-line"
            />
            <Input
              aria-label={label}
              value={value.color_roles[role]}
              pattern="#[0-9A-Fa-f]{6}"
              onChange={(e) => setColor(role, e.target.value)}
              required
            />
          </span>
        </Field>
      ))}
      {(["display", "body"] as const).map((role) => {
        const t = typo(role);
        const option = fonts.find((f) => f.family === t.family);
        return (
          <Field key={role} label={role === "display" ? "Display font" : "Body font"} hint="Open-licence (OFL) catalog only">
            <span className="flex gap-2">
              <select
                aria-label={role === "display" ? "Display font" : "Body font"}
                className="flex-1 rounded-md border border-line bg-transparent px-2 py-2"
                value={t.family}
                onChange={(e) => {
                  const f = fonts.find((x) => x.family === e.target.value);
                  const w = f && !f.weights.includes(t.weight) ? f.weights[0] : t.weight;
                  setTypo(role, e.target.value, w);
                }}
              >
                {(fonts.length ? fonts : [{ family: t.family, weights: [t.weight], licence: "" }]).map((f) => (
                  <option key={f.family} value={f.family}>
                    {f.family}
                  </option>
                ))}
              </select>
              <select
                aria-label={role === "display" ? "Display weight" : "Body weight"}
                className="rounded-md border border-line bg-transparent px-2 py-2"
                value={t.weight}
                onChange={(e) => setTypo(role, t.family, Number(e.target.value))}
              >
                {(option?.weights ?? [t.weight]).map((w) => (
                  <option key={w} value={w}>
                    {w === 700 ? "Bold" : "Regular"}
                  </option>
                ))}
              </select>
            </span>
          </Field>
        );
      })}
    </div>
  );
}

export function CreateBrandForm({ workspaceId, onCreated }: { workspaceId: string; onCreated: (id: string) => void }) {
  const [identity, setIdentity] = useState<VisualIdentity>(DEFAULT_IDENTITY);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name"));
    setBusy(true);
    setError(null);
    try {
      const brand = await api.createBrand(workspaceId, name, identity);
      onCreated(brand.id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} aria-label="Create brand" className="flex flex-col gap-4 rounded-xl border border-line p-6">
      <h2 className="text-lg font-semibold">New brand</h2>
      <Field label="Brand name">
        <Input name="name" required maxLength={200} />
      </Field>
      <VisualIdentityFields value={identity} onChange={setIdentity} />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy}>
        Create brand
      </Button>
    </form>
  );
}
