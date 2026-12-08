import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto grid min-h-dvh max-w-md content-start gap-8 px-6 py-16">
      <Link href="/" className="font-display text-2xl tracking-tight">
        Aether
      </Link>
      {children}
    </main>
  );
}
