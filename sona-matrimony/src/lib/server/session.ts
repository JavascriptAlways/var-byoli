import "server-only";

import type { NextRequest, NextResponse } from "next/server";

/**
 * Server-side session handling for the backend-for-frontend (BFF).
 *
 * The NestJS API returns the access and refresh tokens in its JSON body. The
 * browser never sees them: the Next.js route handlers under /api keep them in
 * HttpOnly cookies and attach the access token when they call the API.
 */

export const API_URL = (process.env.API_URL ?? "http://localhost:3000/api/v1").replace(/\/$/, "");

const secure = process.env.NODE_ENV === "production";

export const COOKIES = {
  /** Access JWT. Sent only to /api route handlers. */
  access: "sona_at",
  /** Opaque single-use refresh token. Sent only to /api route handlers. */
  refresh: "sona_rt",
  /**
   * Holds no secret; it only tells proxy.ts that a session probably exists, so
   * page requests (which never receive the token cookies) can be redirected.
   */
  hint: "sona_session",
} as const;

/** Matches the backend default REFRESH_TOKEN_TTL (30 days). */
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
};

export type AuthResponse<User = unknown> = TokenPair & { user: User };

export function setSessionCookies(response: NextResponse, tokens: TokenPair): void {
  const base = { httpOnly: true, secure, sameSite: "lax" as const };
  // Expire the cookie a little before the token so we refresh ahead of a 401.
  response.cookies.set(COOKIES.access, tokens.accessToken, {
    ...base,
    path: "/api",
    maxAge: Math.max(tokens.expiresIn - 30, 30),
  });
  response.cookies.set(COOKIES.refresh, tokens.refreshToken, {
    ...base,
    path: "/api",
    maxAge: REFRESH_MAX_AGE,
  });
  response.cookies.set(COOKIES.hint, "1", { ...base, path: "/", maxAge: REFRESH_MAX_AGE });
}

export function clearSessionCookies(response: NextResponse): void {
  for (const [name, path] of [
    [COOKIES.access, "/api"],
    [COOKIES.refresh, "/api"],
    [COOKIES.hint, "/"],
  ] as const) {
    response.cookies.set(name, "", { httpOnly: true, secure, sameSite: "lax", path, maxAge: 0 });
  }
}

/**
 * Refresh tokens are single use, and the API revokes the whole session when one
 * is presented twice. Pages fire several requests at once, so every request that
 * holds the same expired session must share one refresh call. Results stay here
 * briefly so a request that still carries the old cookie gets the new pair.
 *
 * This is per server process. With several Next.js instances, route a session's
 * requests to one instance or move this map to Redis.
 */
const inflightRefreshes = new Map<string, Promise<TokenPair | null>>();
const REUSE_WINDOW_MS = 20_000;

export function refreshSession(refreshToken: string): Promise<TokenPair | null> {
  const existing = inflightRefreshes.get(refreshToken);
  if (existing) return existing;

  const pending = (async () => {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });
      if (!res.ok) return null;
      const body = (await res.json()) as TokenPair;
      return { accessToken: body.accessToken, refreshToken: body.refreshToken, expiresIn: body.expiresIn };
    } catch {
      return null;
    }
  })();

  inflightRefreshes.set(refreshToken, pending);
  setTimeout(() => inflightRefreshes.delete(refreshToken), REUSE_WINDOW_MS).unref?.();
  return pending;
}

/** Headers to pass the caller's address on to the API, for its per-IP rate limits. */
export function forwardedHeaders(request: NextRequest): Record<string, string> {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded ? { "x-forwarded-for": forwarded } : {};
}

/**
 * Mutating /api requests must carry this header. A cross-site form or image tag
 * cannot set a custom header, so this blocks CSRF on top of SameSite=Lax.
 */
export const CSRF_HEADER = "x-sona-request";

export function hasCsrfHeader(request: NextRequest): boolean {
  return request.headers.get(CSRF_HEADER) === "1";
}
