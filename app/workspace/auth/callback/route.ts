import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

function safeNext(raw: string | null): string {
  if (raw && raw.startsWith("/workspace") && !raw.startsWith("//")) return raw;
  return "/workspace/dashboard";
}

/**
 * Email verification + password-recovery landing.
 * Exchanges the PKCE `code` for a session (cookies set via the server client),
 * then redirects to a validated in-workspace `next` path.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const errorDescription =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (errorDescription) {
    const url = new URL("/workspace/login", origin);
    url.searchParams.set("error", errorDescription);
    return NextResponse.redirect(url);
  }

  if (!code || !isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/workspace/login", origin));
  }

  const supabase = createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const url = new URL("/workspace/login", origin);
    url.searchParams.set(
      "error",
      "That link is invalid or has expired. Please sign in or request a new link."
    );
    return NextResponse.redirect(url);
  }

  return NextResponse.redirect(new URL(next, origin));
}
