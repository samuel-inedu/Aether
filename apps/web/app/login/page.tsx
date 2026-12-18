import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in · AETHER" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">AETHER</p>
      <LoginForm />
    </main>
  );
}
