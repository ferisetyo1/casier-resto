import { NextResponse, type NextRequest } from "next/server";

const STAFF_PREFIXES = ["/pos", "/kitchen", "/admin", "/print"];

/**
 * Optimistic only: the cookie is a hint. Every page, server action, and route
 * handler re-checks the session and role server-side.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isStaffRoute = STAFF_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (!isStaffRoute) return NextResponse.next();

  const hasSession = Boolean(request.cookies.get("kr_session")?.value);
  if (hasSession) return NextResponse.next();

  const login = new URL("/login", request.url);
  login.searchParams.set("next", pathname);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/pos/:path*", "/kitchen/:path*", "/admin/:path*", "/print/:path*"],
};
