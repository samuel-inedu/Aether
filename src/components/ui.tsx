"use client";

import { useFormStatus } from "react-dom";
import type { ComponentProps, ReactNode } from "react";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-60";

export function SubmitButton({ children, pendingText, ...rest }: ComponentProps<"button"> & { pendingText: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={`${base} w-full bg-accent text-accent-ink hover:opacity-90`} {...rest}>
      {pending ? pendingText : children}
    </button>
  );
}

export function SecondaryButton({ children, ...rest }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={`${base} w-full border border-border-strong bg-transparent text-ink hover:bg-surface`} {...rest}>
      {children}
    </button>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  ...input
}: ComponentProps<"input"> & { id: string; label: string; error?: string; hint?: ReactNode }) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="min-h-11 rounded-md border border-border-strong bg-bg px-3 py-2 text-ink aria-[invalid=true]:border-ember"
        {...input}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-ember">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-ember px-3 py-2 text-sm text-ember">
      {message}
    </p>
  );
}
