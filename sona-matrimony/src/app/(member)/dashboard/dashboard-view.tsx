"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorNotice, PageHeader, ProfileCard } from "@/components/member/ui";
import { allItems, useConversations, useInterests, useMatches, useMyProfile, useShortlist } from "@/lib/api/queries";
import type { Profile } from "@/lib/api/types";

export default function DashboardView() {
  const mine = useMyProfile();
  const firstName = mine.data?.fullName.split(" ")[0];

  return (
    <div className="member-stack">
      <PageHeader
        eyebrow="Your dashboard"
        title={
          <>
            Welcome{firstName ? `, ${firstName}` : ""} <em>back.</em>
          </>
        }
      />
      {mine.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : mine.isError ? (
        <ErrorNotice error={mine.error} retry={() => mine.refetch()} />
      ) : (
        <ProfileStatusCard profile={mine.data} />
      )}
      {mine.data?.approvalStatus === "approved" && (
        <>
          <ActivityTiles />
          <LatestMatches />
        </>
      )}
    </div>
  );
}

function ProfileStatusCard({ profile }: { profile: Profile | null }) {
  const status = !profile
    ? {
        badge: "Not started",
        variant: "outline" as const,
        title: "Create your profile",
        body: "Tell people about yourself, your family and what you're looking for. Profiles are reviewed before they appear in search.",
        cta: { href: "/profile/edit", label: "Start my profile" },
      }
    : profile.approvalStatus === "pending"
      ? {
          badge: "In review",
          variant: "secondary" as const,
          title: "Your profile is being reviewed",
          body: "Our team checks every profile to keep Sona Matrimony genuine. It usually takes less than a day.",
          cta: { href: "/profile", label: "View my profile" },
        }
      : profile.approvalStatus === "rejected"
        ? {
            badge: "Changes needed",
            variant: "destructive" as const,
            title: "Your profile needs a few changes",
            body: profile.rejectionReason ?? "Please review your profile and submit it again.",
            cta: { href: "/profile/edit", label: "Update my profile" },
          }
        : profile.isHidden
          ? {
              badge: "Hidden",
              variant: "outline" as const,
              title: "Your profile is hidden",
              body: "Other members can't find or view you until you show your profile again.",
              cta: { href: "/profile", label: "Manage visibility" },
            }
          : {
              badge: "Live",
              variant: "default" as const,
              title: "You're visible to other members",
              body: "Your profile is approved and appears in search and matches.",
              cta: { href: "/profile/edit", label: "Edit profile" },
            };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-3">
          <CardTitle className="member-card-title">{status.title}</CardTitle>
          <Badge variant={status.variant}>{status.badge}</Badge>
        </div>
        <CardDescription>{status.body}</CardDescription>
      </CardHeader>
      <CardFooter className="gap-2">
        <Button asChild>
          <Link href={status.cta.href}>{status.cta.label}</Link>
        </Button>
        {profile?.approvalStatus === "approved" && (
          <Button variant="outline" asChild>
            <Link href="/matches">See my matches</Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

function ActivityTiles() {
  const received = useInterests("received", "pending");
  const conversations = useConversations();
  const shortlist = useShortlist();

  const count = (q: { data?: { pages: { items: unknown[]; nextCursor: string | null }[] } }) => {
    const first = q.data?.pages[0];
    if (!first) return "–";
    return first.nextCursor ? `${first.items.length}+` : String(first.items.length);
  };
  const unread = conversations.data?.reduce((n, c) => n + c.unreadCount, 0);

  const tiles = [
    { href: "/interests", value: count(received), label: "New interests" },
    { href: "/messages", value: unread === undefined ? "–" : String(unread), label: "Unread messages" },
    { href: "/shortlist", value: count(shortlist), label: "Shortlisted" },
  ];

  return (
    <div className="stat-tiles">
      {tiles.map((t) => (
        <Link key={t.href} href={t.href} className="stat-tile">
          <span className="stat-value">{t.value}</span>
          <span className="stat-label">{t.label}</span>
        </Link>
      ))}
    </div>
  );
}

function LatestMatches() {
  const matches = useMatches();
  const items = allItems(matches.data).slice(0, 3);
  if (matches.isPending) return <Skeleton className="h-40 w-full" />;
  if (matches.isError || items.length === 0) return null;

  return (
    <section className="member-stack">
      <div className="section-row">
        <h2 className="member-card-title">New matches for you</h2>
        <Link className="field-link" href="/matches">
          See all
        </Link>
      </div>
      <div className="member-list">
        {items.map((p) => (
          <ProfileCard key={p.userId} profile={p} />
        ))}
      </div>
    </section>
  );
}
