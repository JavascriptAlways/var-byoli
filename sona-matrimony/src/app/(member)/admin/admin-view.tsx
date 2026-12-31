"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InputField, TextareaField } from "@/components/member/fields";
import { ProfileDetails } from "@/components/member/profile-details";
import { Avatar, EmptyState, ErrorNotice, ListSkeleton, LoadMore, PageHeader, ProfileSummary } from "@/components/member/ui";
import { FormError } from "@/app/components/form-fields";
import {
  allItems,
  useAdminProfiles,
  useAdminStats,
  useAdminUsers,
  useReviewProfile,
  useSetUserStatus,
} from "@/lib/api/queries";
import type { Profile, User } from "@/lib/api/types";
import { useMe } from "@/lib/auth/hooks";
import { formatDate } from "@/lib/profile/format";

export default function AdminView() {
  const me = useMe();
  if (me.isPending) return <Skeleton className="h-96 w-full" />;
  // The API enforces this too; the check here only avoids a page of 403s.
  if (me.data?.role !== "admin") {
    return <EmptyState title="Admins only">You don&apos;t have access to this page.</EmptyState>;
  }

  return (
    <div className="member-stack">
      <PageHeader
        eyebrow="Moderation"
        title={
          <>
            Admin <em>console.</em>
          </>
        }
        description="Every profile is reviewed before other members can see it."
      />
      <Stats />
      <Tabs defaultValue="review">
        <TabsList>
          <TabsTrigger value="review">Profile review</TabsTrigger>
          <TabsTrigger value="users">Members</TabsTrigger>
        </TabsList>
        <TabsContent value="review">
          <ReviewQueue />
        </TabsContent>
        <TabsContent value="users">
          <UserList currentAdminId={me.data.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stats() {
  const stats = useAdminStats();
  if (stats.isPending) return <Skeleton className="h-24 w-full" />;
  if (stats.isError) return <ErrorNotice error={stats.error} retry={() => stats.refetch()} />;

  const { usersByStatus: u, profilesByApprovalStatus: p, interestsByStatus: i } = stats.data;
  const tiles: [string, number][] = [
    ["Active members", u.active ?? 0],
    ["Suspended", u.suspended ?? 0],
    ["Awaiting review", p.pending ?? 0],
    ["Approved profiles", p.approved ?? 0],
    ["Connections made", i.accepted ?? 0],
  ];
  return (
    <div className="stat-tiles">
      {tiles.map(([label, value]) => (
        <div key={label} className="stat-tile">
          <span className="stat-value">{value.toLocaleString("en-IN")}</span>
          <span className="stat-label">{label}</span>
        </div>
      ))}
    </div>
  );
}

function ReviewQueue() {
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const profiles = useAdminProfiles(status);
  const items = allItems(profiles.data);

  return (
    <div className="member-stack">
      <label className="inline-filter">
        Show
        <select className="member-input member-select" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          <option value="pending">Awaiting review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </label>
      {profiles.isPending ? (
        <ListSkeleton />
      ) : profiles.isError ? (
        <ErrorNotice error={profiles.error} retry={() => profiles.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title={status === "pending" ? "All caught up" : "Nothing here"}>
          {status === "pending" ? "No profiles are waiting for review." : null}
        </EmptyState>
      ) : (
        <>
          <div className="member-list">
            {items.map((p) => (
              <ReviewItem key={p.userId} profile={p} />
            ))}
          </div>
          <LoadMore query={profiles} />
        </>
      )}
    </div>
  );
}

function ReviewItem({ profile }: { profile: Profile }) {
  const review = useReviewProfile();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");

  const decide = (status: "approved" | "rejected") =>
    review.mutate(
      { userId: profile.userId, status, reason: status === "rejected" ? reason.trim() : undefined },
      {
        onSuccess: () => {
          setRejectOpen(false);
          setReason("");
          toast.success(status === "approved" ? `${profile.fullName} approved.` : `${profile.fullName} sent back with your reason.`);
        },
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-4">
          <Avatar name={profile.fullName} photo={profile.photo} size={64} />
          <div className="min-w-0 flex-1">
            <CardTitle className="member-card-title flex flex-wrap items-center gap-2">
              {profile.fullName}
              {profile.approvalStatus && <Badge variant="secondary">{profile.approvalStatus}</Badge>}
            </CardTitle>
            <ProfileSummary profile={profile} />
            <p className="field-hint">Last updated {formatDate(profile.updatedAt)}</p>
            {profile.rejectionReason && <p className="field-error">Rejected: {profile.rejectionReason}</p>}
          </div>
        </div>
      </CardHeader>
      <CardContent className="member-stack">
        <details className="more-filters">
          <summary>Full profile, photos and about</summary>
          <div className="pt-4">
            <ProfileDetails profile={profile} />
          </div>
        </details>
        <div className="profile-actions">
          {profile.approvalStatus !== "approved" && (
            <Button onClick={() => decide("approved")} disabled={review.isPending}>
              Approve
            </Button>
          )}
          {profile.approvalStatus !== "rejected" && (
            <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">Request changes</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Request changes from {profile.fullName}</DialogTitle>
                  <DialogDescription>The member sees this reason on their profile page.</DialogDescription>
                </DialogHeader>
                <TextareaField
                  label="Reason"
                  rows={4}
                  maxLength={300}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Please add a clear photo of your face."
                  description={`${reason.length}/300`}
                />
                <FormError message={review.error?.message} />
                <DialogFooter>
                  <Button variant="outline" onClick={() => setRejectOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={() => decide("rejected")} disabled={!reason.trim() || review.isPending}>
                    Send back
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function UserList({ currentAdminId }: { currentAdminId: string }) {
  const [status, setStatus] = useState<"" | "active" | "suspended">("");
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const users = useAdminUsers(status || undefined, submitted || undefined);
  const items = allItems(users.data);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(query.trim());
  };

  return (
    <div className="member-stack">
      <form className="admin-user-filters" onSubmit={onSearch}>
        <InputField label="Email contains" value={query} onChange={(e) => setQuery(e.target.value)} className="flex-1" />
        <label className="inline-filter">
          Status
          <select className="member-input member-select" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
        <Button type="submit">Search</Button>
      </form>
      {users.isPending ? (
        <ListSkeleton />
      ) : users.isError ? (
        <ErrorNotice error={users.error} retry={() => users.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="No members found" />
      ) : (
        <>
          <ul className="admin-users">
            {items.map((u) => (
              <UserRow key={u.id} user={u} isSelf={u.id === currentAdminId} />
            ))}
          </ul>
          <LoadMore query={users} />
        </>
      )}
    </div>
  );
}

function UserRow({ user, isSelf }: { user: User; isSelf: boolean }) {
  const setStatus = useSetUserStatus();
  const suspended = user.status === "suspended";
  return (
    <li>
      <span className="min-w-0 flex-1">
        <strong className="block truncate">{user.email}</strong>
        <small className="text-muted-foreground">
          {user.role === "admin" ? "Admin · " : ""}Joined {formatDate(user.createdAt)}
          {user.phone ? ` · ${user.phone}` : ""}
        </small>
      </span>
      <Badge variant={suspended ? "destructive" : "outline"}>{user.status}</Badge>
      {!isSelf && (
        <Button
          variant={suspended ? "outline" : "destructive"}
          disabled={setStatus.isPending}
          onClick={() =>
            setStatus.mutate(
              { userId: user.id, status: suspended ? "active" : "suspended" },
              {
                onSuccess: (u) => toast.success(`${u.email} is now ${u.status}.`),
                onError: (e) => toast.error(e.message),
              },
            )
          }
        >
          {suspended ? "Reactivate" : "Suspend"}
        </Button>
      )}
    </li>
  );
}
