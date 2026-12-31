import { NextResponse, type NextRequest } from "next/server";
import { API_URL, COOKIES, clearSessionCookies, hasCsrfHeader } from "@/lib/server/session";

/** Revokes this device's refresh token, then clears the session cookies whatever the API answers. */
export async function POST(request: NextRequest) {
  if (!hasCsrfHeader(request)) {
    return NextResponse.json({ statusCode: 403, message: "Missing request header" }, { status: 403 });
  }

  const refreshToken = request.cookies.get(COOKIES.refresh)?.value;
  if (refreshToken) {
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });
    } catch {
      // Signing out locally still matters if the API is unreachable.
    }
  }

  const response = new NextResponse(null, { status: 204 });
  clearSessionCookies(response);
  return response;
}
