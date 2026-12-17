// Aerospace Propulsion — teacher dashboard data.
// GET -> prop_dashboard() payload (students, recent events, session time).
// Admin only: requires the Argus Workspace admin session (Supabase Auth
// cookie + cw_profiles.role='admin', not suspended). Unauthenticated ->
// 401, signed-in non-admin -> 403. The RPC itself also raises unless
// cw_is_admin(), so the data is protected even if this route is bypassed.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCwSession } from "@/lib/workspace/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Dashboard is not connected to its database yet." },
      { status: 503 }
    );
  }
  const session = await getCwSession();
  if (!session.user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const supabase = createClient();
  const { data, error } = await supabase.rpc("prop_dashboard");
  if (error) {
    const status = /admin/i.test(error.message) ? 403 : 500;
    return NextResponse.json(
      { error: "Could not load dashboard data." },
      { status }
    );
  }
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
