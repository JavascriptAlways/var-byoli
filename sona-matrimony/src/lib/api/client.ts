/**
 * Browser-side API client. Every call goes to this app's own /api routes
 * (same origin); they add the tokens and forward to the NestJS API.
 */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Validation messages from the API, one per invalid field. */
    readonly details: string[] = [],
    /** Seconds to wait, from Retry-After on a 429. */
    readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | number | boolean | string[] | null | undefined>;

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
};

/** Every non-GET call sends this; the /api routes reject mutations without it (CSRF guard). */
const CSRF_HEADERS = { "x-sona-request": "1" };

const FRIENDLY: Record<number, string> = {
  401: "Your session has ended. Please sign in again.",
  403: "You don't have access to this.",
  404: "We couldn't find that.",
  429: "Too many attempts. Please wait a moment and try again.",
  500: "Something went wrong on our side. Please try again.",
  502: "The service is unavailable. Please try again shortly.",
};

function toQueryString(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length) params.set(key, value.join(","));
    } else {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

async function toApiError(res: Response): Promise<ApiError> {
  let message = FRIENDLY[res.status] ?? "Something went wrong. Please try again.";
  let details: string[] = [];
  try {
    const body = (await res.json()) as { message?: unknown };
    const raw = body.message;
    if (typeof raw === "string" && raw) {
      message = raw;
    } else if (Array.isArray(raw)) {
      details = raw.map((item) =>
        typeof item === "string" ? item : String((item as { message?: unknown })?.message ?? item),
      );
      if (details.length) message = details[0];
    }
  } catch {
    // Non-JSON error body: keep the friendly message.
  }
  // A 5xx message from the server is not meant for end users.
  if (res.status >= 500) message = FRIENDLY[res.status] ?? FRIENDLY[500];
  const retryAfter = Number(res.headers.get("retry-after")) || undefined;
  return new ApiError(res.status, message, details, retryAfter);
}

async function request<T>(url: string, { method = "GET", body, query, signal }: RequestOptions): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url + toQueryString(query), {
      method,
      signal,
      credentials: "same-origin",
      headers: {
        ...(method === "GET" ? {} : CSRF_HEADERS),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  if (!res.ok) throw await toApiError(res);
  const text = res.status === 204 ? "" : await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Calls the NestJS API, e.g. api("/users/me") → GET /api/v1/users/me. */
export function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return request<T>(`/api/v1${path}`, options);
}

/** Calls this app's session routes (sign in, register, sign out). */
export function sessionApi<T>(action: "login" | "register" | "logout", body?: unknown): Promise<T> {
  return request<T>(`/api/session/${action}`, { method: "POST", body });
}

export function isApiError(error: unknown, status?: number): error is ApiError {
  return error instanceof ApiError && (status === undefined || error.status === status);
}
