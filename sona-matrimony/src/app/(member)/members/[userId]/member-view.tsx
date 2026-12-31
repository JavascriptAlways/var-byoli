"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Ban, Bookmark, BookmarkCheck, Heart, MessageCircle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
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
import { TextareaField } from "@/components/member/fields";
import { ProfileDetails } from "@/components/member/profile-details";
import { EmptyState, ErrorNotice } from "@/components/member/ui";
import { FormError } from "@/app/components/form-fields";
import { isApiError } from "@/lib/api/client";
import {
  allItems,
  useProfile,
  useSendInterest,
  useShortlist,
  useToggleBlock,
  useToggleShortlist,
} from "@/lib/api/queries";
import type { Profile } from "@/lib/api/types";
import { useMe } from "@/lib/auth/hooks";

export default function MemberView() {
  const { userId } = useParams<{ userId: string }>();
  const router = useRouter();
  const me = useMe();
  const profile = useProfile(userId);

  const isSelf = me.data?.id === userId;
  useEffect(() => {
    if (isSelf) router.replace("/profile");
  }, [isSelf, router]);

  if (profile.isPending || isSelf) return <Skeleton className="h-96 w-full" />;
  if (profile.isError) {
    if (isApiError(profile.error, 404) || isApiError(profile.error, 400)) {
      return (
        <EmptyState
          title="This profile isn't available"
          action={
            <Button asChild variant="outline">
              <Link href="/search">Back to search</Link>
            </Button>
          }
        >
          It may be hidden, under review, or no longer on Sona Matrimony.
        </EmptyState>
      );
    }
    return <ErrorNotice error={profile.error} retry={() => profile.refetch()} />;
  }

  return <ProfileDetails profile={profile.data} actions={<MemberActions profile={profile.data} />} />;
}

function MemberActions({ profile }: { profile: Profile }) {
  const connected = Boolean(profile.contact);
  return (
    <>
      {connected ? (
        <Button asChild>
          <Link href={`/messages/${profile.userId}`}>
            <MessageCircle aria-hidden="true" /> Message
          </Link>
        </Button>
      ) : (
        <SendInterestButton profile={profile} />
      )}
      <ShortlistButton userId={profile.userId} />
      <BlockButton profile={profile} />
    </>
  );
}

function SendInterestButton({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const send = useSendInterest();
  const firstName = profile.fullName.split(" ")[0];

  const submit = () =>
    send.mutate(
      { receiverId: profile.userId, message: message.trim() || undefined },
      {
        onSuccess: () => {
          setOpen(false);
          setMessage("");
          toast.success(`Interest sent to ${firstName}. We'll let you know when they reply.`);
        },
      },
    );

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) send.reset();
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Heart aria-hidden="true" /> Send interest
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send interest to {firstName}</DialogTitle>
          <DialogDescription>
            If {firstName} accepts, you can see each other&apos;s contact details and start messaging.
          </DialogDescription>
        </DialogHeader>
        <TextareaField
          label="Add a note (optional)"
          rows={4}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          description={`${message.length}/500`}
          placeholder="A short, friendly introduction…"
        />
        {/* 409 explains the state: already sent, they sent you one, or already connected. */}
        <FormError message={send.error?.message} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={send.isPending}>
            {send.isPending ? "Sending…" : "Send interest"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ShortlistButton({ userId }: { userId: string }) {
  const shortlist = useShortlist();
  const toggle = useToggleShortlist();
  // The first page (20 newest) covers most cases; adding is idempotent either way.
  const saved = allItems(shortlist.data).some((e) => e.userId === userId);

  return (
    <Button
      variant="outline"
      disabled={toggle.isPending || shortlist.isPending}
      aria-pressed={saved}
      onClick={() =>
        toggle.mutate(
          { userId, add: !saved },
          {
            onSuccess: () => toast.success(saved ? "Removed from your shortlist." : "Saved to your shortlist."),
            onError: (e) => toast.error(e.message),
          },
        )
      }
    >
      {saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
      {saved ? "Shortlisted" : "Shortlist"}
    </Button>
  );
}

function BlockButton({ profile }: { profile: Profile }) {
  const router = useRouter();
  const block = useToggleBlock();
  const firstName = profile.fullName.split(" ")[0];

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="text-destructive">
          <Ban aria-hidden="true" /> Block
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Block {firstName}?</AlertDialogTitle>
          <AlertDialogDescription>
            You won&apos;t see each other in search, interests, shortlists or messages, and neither of you can open
            the other&apos;s profile. You can unblock from Settings at any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              block.mutate(
                { userId: profile.userId, block: true },
                {
                  onSuccess: () => {
                    toast.success(`${firstName} has been blocked.`);
                    router.push("/search");
                  },
                  onError: (e) => toast.error(e.message),
                },
              )
            }
          >
            Block
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
