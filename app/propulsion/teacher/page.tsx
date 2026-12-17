// Aerospace Propulsion — teacher dashboard (/propulsion/teacher).
// Behind the Argus Workspace admin auth: same Supabase Auth account and
// cw_profiles admin check as /workspace/admin. requireCwAdmin() redirects
// to /workspace/login (which only returns within /workspace*), so this
// page checks getCwSession() itself and renders its own sign-in form
// using the same credentials when the visitor is not the admin.
import { getCwSession } from "@/lib/workspace/auth";
import TeacherDashboard from "./dashboard";
import TeacherLogin from "./login";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Teacher dashboard · Aerospace Propulsion",
  robots: { index: false, follow: false },
};

export default async function PropulsionTeacherPage() {
  const session = await getCwSession();
  if (!session.isAdmin) {
    return <TeacherLogin signedInEmail={session.user?.email || null} />;
  }
  return <TeacherDashboard adminEmail={session.user?.email || ""} />;
}
