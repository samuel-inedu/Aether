"use client";

import { useActionState } from "react";
import { signUp, type FormState } from "@/app/auth/actions";
import { Turnstile } from "@/components/turnstile";
import { Field, FormError, SubmitButton } from "@/components/ui";

export function SignUpForm() {
  const [state, action] = useActionState<FormState, FormData>(signUp, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormError message={state.error} />
      <Field id="displayName" label="Your name" autoComplete="name" required defaultValue={state.values?.displayName} error={fe.displayName} />
      <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email" required defaultValue={state.values?.email} error={fe.email} />
      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        minLength={10}
        hint="At least 10 characters. A short sentence works well."
        error={fe.password}
      />
      <div className="grid gap-1.5">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="isAdult"
            required
            className="mt-1 size-5 accent-accent"
            aria-invalid={fe.isAdult ? true : undefined}
            aria-describedby={fe.isAdult ? "isAdult-error" : undefined}
          />
          <span>I am 18 or older.</span>
        </label>
        {fe.isAdult ? (
          <p id="isAdult-error" className="text-sm text-ember">
            {fe.isAdult}
          </p>
        ) : null}
      </div>
      <Turnstile resetKey={state} />
      <SubmitButton pendingText="Creating your account…">Create account</SubmitButton>
    </form>
  );
}
