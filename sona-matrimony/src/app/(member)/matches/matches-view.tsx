"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  ListSkeleton,
  LoadMore,
  NeedsProfileNotice,
  PageHeader,
  ProfileCard,
} from "@/components/member/ui";
import { allItems, useMatches, useMyProfile } from "@/lib/api/queries";

export default function MatchesView() {
  const matches = useMatches();
  const mine = useMyProfile();
  const hasPreferences = Boolean(mine.data?.partnerPreferences && Object.keys(mine.data.partnerPreferences).length);
  const items = allItems(matches.data);

  return (
    <div className="member-stack">
      <PageHeader
        eyebrow="Chosen for you"
        title={
          <>
            Your <em>matches.</em>
          </>
        }
        description="Members who fit the partner preferences on your profile, newest first."
        action={
          <Button variant="outline" asChild>
            <Link href="/profile/edit">Adjust preferences</Link>
          </Button>
        }
      />

      {matches.isPending ? (
        <ListSkeleton />
      ) : matches.isError ? (
        <NeedsProfileNotice error={matches.error} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matches yet"
          action={
            <Button asChild>
              <Link href={hasPreferences ? "/search" : "/profile/edit"}>
                {hasPreferences ? "Search all members" : "Set partner preferences"}
              </Link>
            </Button>
          }
        >
          {hasPreferences
            ? "Nobody fits all your preferences right now. Try widening them, or browse everyone in search."
            : "Add partner preferences to your profile and we'll show the members who fit them here."}
        </EmptyState>
      ) : (
        <>
          <div className="member-list">
            {items.map((p) => (
              <ProfileCard key={p.userId} profile={p} />
            ))}
          </div>
          <LoadMore query={matches} />
        </>
      )}
    </div>
  );
}
