import { signInWithProvider } from "@/app/auth/actions";
import { SecondaryButton } from "@/components/ui";

const LABELS = { github: "Continue with GitHub", google: "Continue with Google" } as const;

/** OAuth buttons, shown only for providers switched on for this environment (no dead buttons). */
export function enabledProviders(): (keyof typeof LABELS)[] {
  return (process.env.NEXT_PUBLIC_AUTH_PROVIDERS ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter((p): p is keyof typeof LABELS => p in LABELS);
}

export function ProviderButtons({ next }: { next?: string }) {
  const providers = enabledProviders();
  if (providers.length === 0) return null;
  return (
    <div className="grid gap-3">
      {providers.map((p) => (
        <form key={p} action={signInWithProvider}>
          <input type="hidden" name="provider" value={p} />
          <input type="hidden" name="next" value={next ?? "/"} />
          <SecondaryButton type="submit">{LABELS[p]}</SecondaryButton>
        </form>
      ))}
      <p className="flex items-center gap-3 text-sm text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        or with email
      </p>
    </div>
  );
}
