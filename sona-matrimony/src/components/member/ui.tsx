"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/client";
import type { ProfileCard as ProfileCardData } from "@/lib/api/types";
import { MARITAL_LABELS, formatHeight, formatLocation, initials } from "@/lib/profile/format";

export function PageHeader({ eyebrow, title, description, action }: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="member-page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="member-title">{title}</h1>
        {description && <p className="member-lead">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/**
 * Member photos are HTTPS URLs on any host, so a plain <img> is used rather
 * than next/image (which needs every host allow-listed).
 */
export function Avatar({ name, photo, size = 64 }: { name: string; photo?: string | null; size?: number }) {
  return (
    <span className="member-avatar" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  );
}

export function ProfileSummary({ profile }: { profile: ProfileCardData }) {
  return (
    <p className="profile-facts">
      {profile.age} yrs · {formatHeight(profile.heightCm)} · {MARITAL_LABELS[profile.maritalStatus]}
      <br />
      {profile.religion}
      {profile.caste ? `, ${profile.caste}` : ""}
      <br />
      {profile.occupation} · {profile.education}
      <br />
      {formatLocation(profile)}
    </p>
  );
}

/** A member in a list: photo, key facts, link to the full profile, optional actions. */
export function ProfileCard({ profile, children, footnote }: {
  profile: ProfileCardData;
  children?: ReactNode;
  footnote?: ReactNode;
}) {
  return (
    <article className="profile-card">
      <Link href={`/members/${profile.userId}`} className="profile-card-main">
        <Avatar name={profile.fullName} photo={profile.photo} size={72} />
        <div className="min-w-0">
          <h3 className="profile-card-name">{profile.fullName}</h3>
          <ProfileSummary profile={profile} />
          {footnote && <div className="profile-card-footnote">{footnote}</div>}
        </div>
      </Link>
      {children && <div className="profile-card-actions">{children}</div>}
    </article>
  );
}

/** Shown in place of a member whose profile was removed or is no longer visible. */
export function MissingProfileCard({ children }: { children?: ReactNode }) {
  return (
    <article className="profile-card profile-card-missing">
      <p>This member&apos;s profile is no longer available.</p>
      {children && <div className="profile-card-actions">{children}</div>}
    </article>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="member-list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-32 w-full" />
      ))}
    </div>
  );
}

export function ErrorNotice({ error, retry }: { error: unknown; retry?: () => void }) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <Alert variant="destructive" className="form-alert">
      <AlertCircle aria-hidden="true" />
      <AlertDescription>
        {message}
        {retry && (
          <>
            {" "}
            <button type="button" className="link-button" onClick={retry}>
              Try again
            </button>
          </>
        )}
      </AlertDescription>
    </Alert>
  );
}

/**
 * Search and matches need your own approved profile. The API says so with a
 * 403 or 404; turn that into a next step instead of an error.
 */
export function NeedsProfileNotice({ error }: { error: unknown }) {
  if (!isApiError(error, 403) && !isApiError(error, 404)) return <ErrorNotice error={error} />;
  return (
    <EmptyState
      title="Your profile comes first"
      action={
        <Button asChild>
          <Link href="/profile">Go to my profile</Link>
        </Button>
      }
    >
      Once your profile is created and approved by our team, you can browse other members.
    </EmptyState>
  );
}

export function LoadMore({ query }: {
  query: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown };
}) {
  if (!query.hasNextPage) return null;
  return (
    <div className="load-more">
      <Button variant="outline" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
        {query.isFetchingNextPage ? "Loading…" : "Show more"}
      </Button>
    </div>
  );
}
