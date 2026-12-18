import type { Metadata } from "next";
import "./globals.css";

// No remote font loading: the app must start fully offline (local-first constraint).
export const metadata: Metadata = {
  title: "AETHER — Brand Intelligence & Design",
  description: "Local-first AI brand intelligence and design platform.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
