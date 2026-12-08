import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_LOGIN = "/admin/login";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Block admin routes for non-authenticated users.
  // Auth is verified here AND re-checked in every server action/route handler.
  if (pathname.startsWith("/admin") && pathname !== ADMIN_LOGIN) {
    const session = request.cookies.get("authjs.session-token")
      ?? request.cookies.get("__Secure-authjs.session-token");

    if (!session) {
      const loginUrl = new URL(ADMIN_LOGIN, request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Set noindex header on all admin pages
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    // Skip static assets and Next.js internals
    "/((?!_next/static|_next/image|favicon.ico|public/).*)",
  ],
};
