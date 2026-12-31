"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Eye, EyeOff, Pencil } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileDetails } from "@/components/member/profile-details";
import { EmptyState, ErrorNotice } from "@/components/member/ui";
import { useMyProfile, useSaveProfile } from "@/lib/api/queries";
import type { Profile } from "@/lib/api/types";

export default function MyProfileView() {
  const mine = useMyProfile();
  const save = useSaveProfile("update");

  if (mine.isPending) return <Skeleton className="h-96 w-full" />;
  if (mine.isError) return <ErrorNotice error={mine.error} retry={() => mine.refetch()} />;

  const profile = mine.data;
  if (!profile) {
    return (
      <EmptyState
        title="You haven't created a profile yet"
        action={
          <Button asChild>
            <Link href="/profile/edit">Start my profile</Link>
          </Button>
        }
      >
        It takes about five minutes. Once our team approves it, you&apos;ll appear in search and matches.
      </EmptyState>
    );
  }

  const toggleHidden = () =>
    save.mutate(
      { isHidden: !profile.isHidden },
      {
        onSuccess: (p) => toast.success(p.isHidden ? "Your profile is now hidden." : "Your profile is visible again."),
        onError: (e) => toast.error(e.message),
      },
    );

  return (
    <ProfileDetails
      profile={profile}
      banner={<StatusBanner profile={profile} />}
      actions={
        <>
          <Button asChild>
            <Link href="/profile/edit">
              <Pencil aria-hidden="true" /> Edit profile
            </Link>
          </Button>
          <Button variant="outline" onClick={toggleHidden} disabled={save.isPending}>
            {profile.isHidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
            {profile.isHidden ? "Show my profile" : "Hide my profile"}
          </Button>
        </>
      }
    />
  );
}

function StatusBanner({ profile }: { profile: Profile }) {
  if (profile.approvalStatus === "rejected") {
    return (
      <Alert variant="destructive" className="form-alert">
        <AlertTitle>Your profile needs a few changes</AlertTitle>
        <AlertDescription>
          {profile.rejectionReason ?? "Please review your profile."} Edit your profile and it will be reviewed again.
        </AlertDescription>
      </Alert>
    );
  }
  if (profile.approvalStatus === "pending") {
    return (
      <Alert className="form-alert form-alert-info">
        <AlertTitle className="flex items-center gap-2">
          <Badge variant="secondary">In review</Badge> Our team is checking your profile
        </AlertTitle>
        <AlertDescription>Other members will see it once it&apos;s approved, usually within a day.</AlertDescription>
      </Alert>
    );
  }
  if (profile.isHidden) {
    return (
      <Alert className="form-alert form-alert-info">
        <AlertTitle>Your profile is hidden</AlertTitle>
        <AlertDescription>Nobody can find or open it until you show it again.</AlertDescription>
      </Alert>
    );
  }
  return null;
}
