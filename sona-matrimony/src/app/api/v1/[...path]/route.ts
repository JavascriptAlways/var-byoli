import { NextResponse, type NextRequest } from "next/server";
import {
  API_URL,
  COOKIES,
  clearSessionCookies,
  forwardedHeaders,
  hasCsrfHeader,
  refreshSession,
  setSessionCookies,
  type TokenPair,
} from "@/lib/server/session";

/**
 * Same-origin proxy to the NestJS API: /api/v1/<path> → API_URL/<path>.
 * It adds the access token from the HttpOnly cookie and refreshes it when it
 * has expired, so client code never handles tokens.
 */

/** Token-issuing endpoints go through /api/session/* so tokens never reach the browser. */
const BLOCKED = new Set(["auth/login", "auth/register", "auth/refresh", "auth/logout"]);

/** After these succeed the API has revoked every session, including this one. */
const ENDS_SESSION: Array<[method: string, path: string]> = [
  ["POST", "auth/logout-all"],
  ["POST", "auth/change-password"],
  ["DELETE", "auth/account"],
];

/**
 * On these a 401 means "wrong password", not "token expired": don't refresh and
 * retry, and don't end the session.
 */
const CHECKS_PASSWORD = new Set(["auth/change-password", "auth/account"]);

/** Response headers worth passing back to the browser. */
const PASS_HEADERS = ["content-type", "retry-after"];

async function handle(request: NextRequest, ctx: RouteContext<"/api/v1/[...path]">) {
  const { path: segments } = await ctx.params;
  const path = segments.map(encodeURIComponent).join("/");
  const method = request.method;

  if (BLOCKED.has(path)) {
    return NextResponse.json({ statusCode: 404, message: "Not found" }, { status: 404 });
  }
  if (method !== "GET" && !hasCsrfHeader(request)) {
    return NextResponse.json({ statusCode: 403, message: "Missing request header" }, { status: 403 });
  }

  // DELETE can carry a body too (DELETE /auth/account sends the password).
  const payload = method === "GET" ? undefined : (await request.text()) || undefined;

  const refreshToken = request.cookies.get(COOKIES.refresh)?.value;
  let accessToken = request.cookies.get(COOKIES.access)?.value;
  let refreshed: TokenPair | null = null;
  let sessionLost = false;

  async function tryRefresh(): Promise<boolean> {
    if (!refreshToken) return false;
    refreshed = await refreshSession(refreshToken);
    if (!refreshed) {
      sessionLost = true;
      return false;
    }
    accessToken = refreshed.accessToken;
    return true;
  }

  if (!accessToken && refreshToken) await tryRefresh();

  const send = () =>
    fetch(`${API_URL}/${path}${request.nextUrl.search}`, {
      method,
      headers: {
        ...forwardedHeaders(request),
        ...(payload ? { "content-type": request.headers.get("content-type") ?? "application/json" } : {}),
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      },
      body: payload,
      cache: "no-store",
    });

  let upstream: Response;
  try {
    upstream = await send();
    // The cookie can outlive the token by a few seconds, or the token was revoked: refresh once.
    if (
      upstream.status === 401 &&
      !refreshed &&
      refreshToken &&
      !CHECKS_PASSWORD.has(path) &&
      (await tryRefresh())
    ) {
      upstream = await send();
    }
  } catch {
    return NextResponse.json(
      { statusCode: 502, message: "The service is unavailable. Please try again shortly." },
      { status: 502 },
    );
  }

  const headers = new Headers();
  for (const name of PASS_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("cache-control", "no-store");

  const hasBody = upstream.status !== 204 && upstream.status !== 205 && upstream.status !== 304;
  const response = new NextResponse(hasBody ? await upstream.arrayBuffer() : null, {
    status: upstream.status,
    headers,
  });

  const endsSession = ENDS_SESSION.some(([m, p]) => m === method && p === path) && upstream.ok;
  if (sessionLost || endsSession) {
    clearSessionCookies(response);
  } else if (refreshed) {
    setSessionCookies(response, refreshed);
  }
  return response;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
