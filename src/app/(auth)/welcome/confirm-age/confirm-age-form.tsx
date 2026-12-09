"use client";

import { useActionState } from "react";
import { confirmAdult, signOut, type FormState } from "@/app/auth/actions";
import { FormError, SecondaryButton, SubmitButton } from "@/components/ui";

export function ConfirmAgeForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(confirmAdult, {});
  return (
    <div className="grid gap-4">
      <form action={action} className="grid gap-5">
        <FormError message={state.error} />
        <input type="hidden" name="next" value={next} />
        <div className="grid gap-1.5">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="isAdult" required className="mt-1 size-5 accent-accent" aria-describedby={state.fieldErrors?.isAdult ? "isAdult-error" : undefined} />
            <span>I am 18 or older.</span>
          </label>
          {state.fieldErrors?.isAdult ? (
            <p id="isAdult-error" className="text-sm text-ember">
              {state.fieldErrors.isAdult}
            </p>
          ) : null}
        </div>
        <SubmitButton pendingText="Saving…">Continue</SubmitButton>
      </form>
      <form action={signOut}>
        <SecondaryButton type="submit">I&apos;m not 18 yet: sign me out</SecondaryButton>
      </form>
    </div>
  );
}
