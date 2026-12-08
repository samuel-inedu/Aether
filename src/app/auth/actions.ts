"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authMessage } from "@/lib/auth-messages";
import { createClient, requestOrigin, safeNext } from "@/lib/supabase/server";

export type FormState = {
  error?: string;
  fieldErrors?: Partial<Record<"email" | "password" | "displayName" | "isAdult", string>>;
  values?: { email?: string; displayName?: string };
};

const email = z.string().trim().toLowerCase().email("Enter an email address like name@example.com.");

const signUpSchema = z.object({
  displayName: z.string().trim().min(1, "Tell us what to call you.").max(80, "Keep it under 80 characters."),
  email,
  password: z.string().min(10, "Use at least 10 characters.").max(128, "Keep it under 128 characters."),
  isAdult: z.literal("on", { error: "You need to be 18 or older to join Aether." }),
});

const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });

function fieldErrors(error: z.ZodError): FormState["fieldErrors"] {
  const out: FormState["fieldErrors"] = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof NonNullable<FormState["fieldErrors"]>;
    out[key] ??= issue.message;
  }
  return out;
}

const captcha = (form: FormData) => String(form.get("cf-turnstile-response") ?? "");

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: String(form.get("email") ?? ""), displayName: String(form.get("displayName") ?? "") };
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const origin = await requestOrigin();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      captchaToken: captcha(form),
      emailRedirectTo: `${origin}/auth/confirm`,
      data: { display_name: parsed.data.displayName, is_adult: true },
    },
  });
  if (error && error.code !== "user_already_exists" && error.code !== "email_exists") {
    return { error: authMessage(error), values };
  }
  // Same screen whether or not the email already had an account (no enumeration).
  redirect(`/auth/check-email?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: String(form.get("email") ?? "") };
  const parsed = signInSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { captchaToken: captcha(form) },
  });
  if (error) return { error: authMessage(error), values };
  redirect(safeNext(String(form.get("next") ?? "")));
}

export async function signInWithProvider(form: FormData): Promise<void> {
  const provider = String(form.get("provider"));
  if (provider !== "github" && provider !== "google") redirect("/auth/error?reason=provider");
  const supabase = await createClient();
  const origin = await requestOrigin();
  const next = safeNext(String(form.get("next") ?? ""));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/auth/error?reason=provider");
  redirect(data.url);
}

export async function confirmAdult(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("isAdult") !== "on") return { fieldErrors: { isAdult: "You need to be 18 or older to use Aether." } };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/sign-in");
  const { error } = await supabase.from("profile").update({ is_adult: true }).eq("id", userId);
  if (error) return { error: "We couldn't save that. Try again in a moment." };
  redirect(safeNext(String(form.get("next") ?? "")));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
