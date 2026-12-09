import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Where to send someone right after sign-in: confirm 18+ first if they haven't (OAuth sign-ups). */
export async function landingPath(supabase: Client, next: string): Promise<string> {
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return "/sign-in";
  const { data: profile } = await supabase.from("profile").select("is_adult").eq("id", userId).maybeSingle();
  if (!profile?.is_adult) return `/welcome/confirm-age?next=${encodeURIComponent(next)}`;
  return next;
}
