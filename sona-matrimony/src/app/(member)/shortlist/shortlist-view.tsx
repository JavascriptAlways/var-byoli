"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  ErrorNotice,
  ListSkeleton,
  LoadMore,
  MissingProfileCard,
  PageHeader,
  ProfileCard,
} from "@/components/member/ui";
import { allItems, useShortlist, useToggleShortlist } from "@/lib/api/queries";
import { formatDate } from "@/lib/profile/format";

export default function ShortlistView() {
  const shortlist = useShortlist();
  const toggle = useToggleShortlist();
  const items = allItems(shortlist.data);

  const remove = (userId: string) =>
    toggle.mutate(
      { userId, add: false },
      { onSuccess: () => toast.success("Removed from your shortlist."), onError: (e) => toast.error(e.message) },
    );

  return (
    <div className="member-stack">
      <PageHeader
        eyebrow="Saved for later"
        title={
          <>
            Your <em>shortlist.</em>
          </>
        }
        description="Only you can see who you've shortlisted."
      />
      {shortlist.isPending ? (
        <ListSkeleton />
      ) : shortlist.isError ? (
        <ErrorNotice error={shortlist.error} retry={() => shortlist.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Your shortlist is empty"
          action={
            <Button asChild>
              <Link href="/matches">Browse your matches</Link>
            </Button>
          }
        >
          Tap &quot;Shortlist&quot; on any profile to keep it here.
        </EmptyState>
      ) : (
        <>
          <div className="member-list">
            {items.map((entry) => {
              const removeButton = (
                <Button variant="outline" onClick={() => remove(entry.userId)} disabled={toggle.isPending}>
                  Remove
                </Button>
              );
              return entry.profile ? (
                <ProfileCard
                  key={entry.userId}
                  profile={entry.profile}
                  footnote={<span className="text-muted-foreground">Saved {formatDate(entry.shortlistedAt)}</span>}
                >
                  {removeButton}
                </ProfileCard>
              ) : (
                <MissingProfileCard key={entry.userId}>{removeButton}</MissingProfileCard>
              );
            })}
          </div>
          <LoadMore query={shortlist} />
        </>
      )}
    </div>
  );
}
