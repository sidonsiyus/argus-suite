// Argus Workspace — server-side auth helpers. Never trust client role checks:
// role comes from cw_profiles (RLS-protected), admin only for the seeded
// admin email or via admin-panel role management.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { CwProfile } from "./types";

export interface CwSession {
  configured: boolean;
  user: { id: string; email: string; emailConfirmed: boolean } | null;
  profile: CwProfile | null;
  isAdmin: boolean;
}

export async function getCwSession(): Promise<CwSession> {
  if (!isSupabaseConfigured()) {
    return { configured: false, user: null, profile: null, isAdmin: false };
  }
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { configured: true, user: null, profile: null, isAdmin: false };
    const { data: profile } = await supabase
      .from("cw_profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    return {
      configured: true,
      user: {
        id: user.id,
        email: user.email ?? "",
        emailConfirmed: Boolean((user as any).email_confirmed_at),
      },
      profile: (profile as CwProfile) ?? null,
      isAdmin: profile?.role === "admin" && !profile?.suspended,
    };
  } catch {
    return { configured: true, user: null, profile: null, isAdmin: false };
  }
}

/** For client-portal pages. Redirects to login when signed out. */
export async function requireCwUser(nextPath: string): Promise<CwSession> {
  const session = await getCwSession();
  if (session.configured && !session.user) {
    redirect(`/workspace/login?next=${encodeURIComponent(nextPath)}`);
  }
  return session;
}

/** For admin pages. Non-admins are bounced to their own dashboard. */
export async function requireCwAdmin(): Promise<CwSession> {
  const session = await getCwSession();
  if (session.configured) {
    if (!session.user) redirect("/workspace/login?next=/workspace/admin");
    if (!session.isAdmin) redirect("/workspace/dashboard");
  }
  return session;
}
