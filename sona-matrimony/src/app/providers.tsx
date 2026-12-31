"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { isApiError } from "@/lib/api/client";

/** Member-area pages; a 401 there means the session is gone. Keep in step with src/proxy.ts. */
const MEMBER_AREA = /^\/(dashboard|profile|members|search|matches|interests|messages|shortlist|settings|admin)(\/|$)/;

let redirecting = false;

/**
 * The /api proxy has already tried to refresh the session before answering 401,
 * so a 401 is final: clear the session cookies and go to sign in.
 */
function handleSessionEnd(error: unknown) {
  if (!isApiError(error, 401) || redirecting || typeof window === "undefined") return;
  const { pathname, search } = window.location;
  if (!MEMBER_AREA.test(pathname)) return;
  redirecting = true;
  const next = encodeURIComponent(pathname + search);
  void fetch("/api/session/logout", { method: "POST", headers: { "x-sona-request": "1" } }).finally(() => {
    // A full reload on purpose: it discards every piece of member data held in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?next=${next}&expired=1`);
  });
}

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleSessionEnd }),
    mutationCache: new MutationCache({ onError: handleSessionEnd }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Retrying a 4xx never helps; retry network blips and 5xx once.
        retry: (failureCount, error) =>
          failureCount < 1 && !(isApiError(error) && error.status >= 400 && error.status < 500),
        refetchOnWindowFocus: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  // A fresh client per server render; one shared client in the browser.
  if (typeof window === "undefined") return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}
