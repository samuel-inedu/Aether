import { AuthGate } from "@/components/auth-gate";

export default function StudioLayout({ children }: LayoutProps<"/studio">) {
  return <AuthGate>{children}</AuthGate>;
}
