import type { ReactNode } from "react";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import MemberHeader from "./member-header";
import "./member.css";

/**
 * Signed-in area. proxy.ts sends visitors without a session to /login; data
 * here is fetched in the browser through the /api proxy, behind Suspense so the
 * static shell still prerenders.
 */
export default function MemberLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site-shell member-shell">
      <Suspense fallback={<div className="member-header" />}>
        <MemberHeader />
      </Suspense>
      <main className="member-main">
        <Suspense fallback={<MemberPageSkeleton />}>{children}</Suspense>
      </main>
      <Toaster position="bottom-center" richColors closeButton />
    </div>
  );
}

function MemberPageSkeleton() {
  return (
    <div className="member-stack" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
