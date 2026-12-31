import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic redirects only. This checks that a session cookie exists, not that
 * it is valid: the API decides that on every request, and the member area sends
 * people back to /login when it answers 401.
 */

/** Must match COOKIES.hint in src/lib/server/session.ts (that module is server-only). */
const SESSION_HINT = "sona_session";

const MEMBER_AREA = ["/dashboard", "/profile", "/members", "/search", "/matches", "/interests", "/messages", "/shortlist", "/settings", "/admin"];
const GUEST_ONLY = ["/login", "/register"];

const inSection = (pathname: string, sections: string[]) =>
  sections.some((s) => pathname === s || pathname.startsWith(`${s}/`));

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = request.cookies.has(SESSION_HINT);

  if (!signedIn && inSection(pathname, MEMBER_AREA)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (signedIn && inSection(pathname, GUEST_ONLY)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/dashboard/:path*",
    "/profile/:path*",
    "/members/:path*",
    "/search/:path*",
    "/matches/:path*",
    "/interests/:path*",
    "/messages/:path*",
    "/shortlist/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
};
