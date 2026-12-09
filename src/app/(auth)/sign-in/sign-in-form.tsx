"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "@/app/auth/actions";
import { Turnstile } from "@/components/turnstile";
import { Field, FormError, SubmitButton } from "@/components/ui";

export function SignInForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormError message={state.error} />
      <input type="hidden" name="next" value={next} />
      <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email" required defaultValue={state.values?.email} error={fe.email} />
      <Field id="password" label="Password" type="password" autoComplete="current-password" required error={fe.password} />
      <Turnstile resetKey={state} />
      <SubmitButton pendingText="Signing in…">Sign in</SubmitButton>
    </form>
  );
}
