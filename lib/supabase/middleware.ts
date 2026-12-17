import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;

  // Mentor OS merged into the Instructor Console Mentor tab (2026-12-17):
  // the standalone app and its separate login are retired. Every
  // /mentor-os URL lands on home, where the instructor login/console lives.
  if (pathname === "/mentor-os" || pathname.startsWith("/mentor-os/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Argus Workspace: only the admin portal is protected. Booking is
  // guest-only (name + email); /workspace/booking/<code> uses a token.
  const cwProtected = /^\/workspace\/admin(\/|$)/.test(pathname);

  // Only run authentication on protected routes
  if (
    !pathname.startsWith("/appointments/coordinator") &&
    pathname !== "/appointments/login" &&
    !cwProtected
  ) {
    return supabaseResponse;
  }

  // Unconfigured Supabase: let Argus Workspace pages render their setup state.
  if (
    cwProtected &&
    (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  ) {
    return supabaseResponse;
  }

  const isPublicStatic =
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/api") ||
    pathname.includes(".");

  if (isPublicStatic) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Authenticate user securely on server using getUser()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Coordinator route protection
  const isCoordinatorRoute = pathname.startsWith("/appointments/coordinator");
  const isCoordinatorLogin =
    pathname === "/appointments/coordinator/login" || pathname === "/appointments/login";

  if (isCoordinatorRoute && !isCoordinatorLogin && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/appointments/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  if (isCoordinatorLogin && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/appointments/coordinator";
    url.searchParams.delete("redirectTo");
    return NextResponse.redirect(url);
  }

  // Argus Workspace: signed-out users go to the workspace login.
  // (Admin role itself is enforced server-side in the admin layout + RLS.)
  if (cwProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/workspace/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
