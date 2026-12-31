"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EmptyState,
  ErrorNotice,
  ListSkeleton,
  LoadMore,
  MissingProfileCard,
  PageHeader,
  ProfileCard,
} from "@/components/member/ui";
import { allItems, useInterests, useRespondToInterest } from "@/lib/api/queries";
import { INTEREST_STATUSES, type Interest, type InterestStatus } from "@/lib/api/types";
import { INTEREST_LABELS, formatDate } from "@/lib/profile/format";

export default function InterestsView() {
  const [status, setStatus] = useState<InterestStatus | "">("pending");

  return (
    <div className="member-stack">
      <PageHeader
        eyebrow="Connections"
        title={
          <>
            Your <em>interests.</em>
          </>
        }
        description="When an interest is accepted, you can both see contact details and start messaging."
      />
      <Tabs defaultValue="received">
        <div className="tabs-bar">
          <TabsList>
            <TabsTrigger value="received">Received</TabsTrigger>
            <TabsTrigger value="sent">Sent</TabsTrigger>
          </TabsList>
          <label className="inline-filter">
            Show
            <select className="member-input member-select" value={status} onChange={(e) => setStatus(e.target.value as InterestStatus | "")}>
              <option value="">All</option>
              {INTEREST_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {INTEREST_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <TabsContent value="received">
          <InterestList direction="received" status={status || undefined} />
        </TabsContent>
        <TabsContent value="sent">
          <InterestList direction="sent" status={status || undefined} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InterestList({ direction, status }: { direction: "sent" | "received"; status?: InterestStatus }) {
  const interests = useInterests(direction, status);
  const items = allItems(interests.data);

  if (interests.isPending) return <ListSkeleton />;
  if (interests.isError) return <ErrorNotice error={interests.error} retry={() => interests.refetch()} />;
  if (items.length === 0) {
    return (
      <EmptyState
        title={direction === "received" ? "No interests here yet" : "You haven't sent any interests here"}
        action={
          direction === "sent" ? (
            <Button asChild>
              <Link href="/matches">See your matches</Link>
            </Button>
          ) : undefined
        }
      >
        {direction === "received"
          ? "A complete profile with good photos gets noticed more often."
          : "Found someone you like? Open their profile and send an interest."}
      </EmptyState>
    );
  }

  return (
    <>
      <div className="member-list">
        {items.map((interest) => (
          <InterestItem key={interest.id} interest={interest} />
        ))}
      </div>
      <LoadMore query={interests} />
    </>
  );
}

const STATUS_VARIANT = {
  pending: "secondary",
  accepted: "default",
  declined: "outline",
  withdrawn: "outline",
} as const;

function InterestItem({ interest }: { interest: Interest }) {
  const respond = useRespondToInterest();
  const other = interest.profile;
  const act = (action: "accept" | "decline" | "withdraw") =>
    respond.mutate(
      { id: interest.id, action, otherUserId: other?.userId },
      {
        onSuccess: () =>
          toast.success(
            action === "accept"
              ? `You're connected with ${other?.fullName ?? "this member"}. Say hello!`
              : action === "decline"
                ? "Interest declined."
                : "Interest withdrawn.",
          ),
        onError: (e) => toast.error(e.message),
      },
    );

  const actions = (
    <>
      {interest.status === "pending" && interest.direction === "received" && (
        <>
          <Button onClick={() => act("accept")} disabled={respond.isPending}>
            Accept
          </Button>
          <Button variant="outline" onClick={() => act("decline")} disabled={respond.isPending}>
            Decline
          </Button>
        </>
      )}
      {interest.status === "pending" && interest.direction === "sent" && (
        <Button variant="outline" onClick={() => act("withdraw")} disabled={respond.isPending}>
          Withdraw
        </Button>
      )}
      {interest.status === "accepted" && other && (
        <Button asChild>
          <Link href={`/messages/${other.userId}`}>Message</Link>
        </Button>
      )}
    </>
  );

  if (!other) return <MissingProfileCard>{actions}</MissingProfileCard>;

  return (
    <ProfileCard
      profile={other}
      footnote={
        <>
          <span className="flex items-center gap-2">
            <Badge variant={STATUS_VARIANT[interest.status]}>{INTEREST_LABELS[interest.status]}</Badge>
            <span className="text-muted-foreground">
              {interest.direction === "received" ? "Received" : "Sent"} {formatDate(interest.createdAt)}
            </span>
          </span>
          {interest.message && <q className="interest-note">{interest.message}</q>}
        </>
      }
    >
      {actions}
    </ProfileCard>
  );
}
