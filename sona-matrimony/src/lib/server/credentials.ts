import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import {
  API_URL,
  forwardedHeaders,
  hasCsrfHeader,
  setSessionCookies,
  type AuthResponse,
} from "./session";

/**
 * Sends credentials to a token-issuing endpoint (login or register), stores the
 * tokens in HttpOnly cookies and returns only the user to the browser.
 */
export async function exchangeCredentials(
  request: NextRequest,
  endpoint: "auth/login" | "auth/register",
): Promise<NextResponse> {
  if (!hasCsrfHeader(request)) {
    return NextResponse.json({ statusCode: 403, message: "Missing request header" }, { status: 403 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_URL}/${endpoint}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...forwardedHeaders(request) },
      body: await request.text(),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { statusCode: 502, message: "The service is unavailable. Please try again shortly." },
      { status: 502 },
    );
  }

  if (!upstream.ok) {
    const headers = new Headers({ "content-type": upstream.headers.get("content-type") ?? "application/json" });
    const retryAfter = upstream.headers.get("retry-after");
    if (retryAfter) headers.set("retry-after", retryAfter);
    return new NextResponse(await upstream.text(), { status: upstream.status, headers });
  }

  const auth = (await upstream.json()) as AuthResponse;
  const response = NextResponse.json({ user: auth.user }, { status: upstream.status });
  setSessionCookies(response, auth);
  return response;
}
