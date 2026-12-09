import { NextResponse, type NextRequest } from "next/server";
import { createClient, safeNext } from "@/lib/supabase/server";
import { landingPath } from "../after-sign-in";

// OAuth (GitHub, Google) returns here with ?code=.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const code = searchParams.get("code");
  if (!code) {
    const reason = searchParams.get("error_code") ?? searchParams.get("error") ?? "missing_code";
    return NextResponse.redirect(`${origin}/auth/error?reason=${encodeURIComponent(reason)}`);
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/auth/error?reason=${encodeURIComponent(error.code ?? "exchange")}`);
  return NextResponse.redirect(`${origin}${await landingPath(supabase, next)}`);
}
