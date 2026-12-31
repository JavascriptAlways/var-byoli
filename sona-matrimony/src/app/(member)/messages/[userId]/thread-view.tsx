"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, EmptyState, ErrorNotice } from "@/components/member/ui";
import { FormError } from "@/app/components/form-fields";
import { isApiError } from "@/lib/api/client";
import { allItems, useMarkRead, useProfile, useSendMessage, useThread } from "@/lib/api/queries";
import { useMe } from "@/lib/auth/hooks";
import { formatShortTime } from "@/lib/profile/format";

export default function ThreadView() {
  const { userId } = useParams<{ userId: string }>();
  const me = useMe();
  const other = useProfile(userId);
  const thread = useThread(userId);
  const send = useSendMessage(userId);
  const markRead = useMarkRead(userId);
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Pages come newest first; show oldest at the top.
  const messages = allItems(thread.data).slice().reverse();
  const latest = messages.at(-1);
  const name = other.data?.fullName ?? "Member";

  // Mark as read when their newest message is unread.
  const unreadFromThem = latest && latest.senderId === userId && !latest.readAt ? latest.id : null;
  const { mutate: markAsRead } = markRead;
  useEffect(() => {
    if (unreadFromThem) markAsRead();
  }, [unreadFromThem, markAsRead]);

  // Follow the conversation as new messages arrive.
  useLayoutEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [latest?.id]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || send.isPending) return;
    send.mutate(body, { onSuccess: () => setDraft("") });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const forbidden = isApiError(thread.error, 403) || isApiError(send.error, 403);

  return (
    <div className="thread">
      <div className="thread-header">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/messages" aria-label="Back to messages">
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
        <Link href={`/members/${userId}`} className="thread-person">
          <Avatar name={name} photo={other.data?.photo} size={44} />
          <span>
            <strong>{name}</strong>
            {other.data && (
              <small>
                {other.data.age} yrs · {other.data.city}
              </small>
            )}
          </span>
        </Link>
      </div>

      <div className="thread-body" aria-live="polite">
        {thread.isPending ? (
          <div className="member-stack">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="ml-auto h-12 w-1/2" />
          </div>
        ) : forbidden ? (
          <EmptyState
            title="You can't message this member"
            action={
              <Button asChild variant="outline">
                <Link href={`/members/${userId}`}>View profile</Link>
              </Button>
            }
          >
            Messaging opens once one of you accepts the other&apos;s interest, and closes if either of you blocks the
            other.
          </EmptyState>
        ) : thread.isError ? (
          <ErrorNotice error={thread.error} retry={() => thread.refetch()} />
        ) : (
          <>
            {thread.hasNextPage && (
              <div className="load-more">
                <Button variant="ghost" onClick={() => thread.fetchNextPage()} disabled={thread.isFetchingNextPage}>
                  {thread.isFetchingNextPage ? "Loading…" : "Load earlier messages"}
                </Button>
              </div>
            )}
            {messages.length === 0 && (
              <p className="thread-empty">You&apos;re connected. Say hello to {name.split(" ")[0]}!</p>
            )}
            {messages.map((m) => {
              const mine = m.senderId === me.data?.id;
              return (
                <div key={m.id} className={mine ? "bubble-row mine" : "bubble-row"}>
                  <div className="bubble">
                    <p>{m.body}</p>
                    <time dateTime={m.createdAt}>
                      {formatShortTime(m.createdAt)}
                      {mine && m.readAt ? " · Seen" : ""}
                    </time>
                  </div>
                </div>
              );
            })}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {!forbidden && (
        <form className="composer" onSubmit={submit}>
          {send.isError && !forbidden && <FormError message={send.error.message} />}
          <div className="composer-row">
            <Textarea
              aria-label={`Message ${name}`}
              placeholder="Write a message… (Enter to send, Shift+Enter for a new line)"
              rows={2}
              maxLength={2000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              className="member-input"
            />
            <Button type="submit" disabled={!draft.trim() || send.isPending} aria-label="Send">
              <Send aria-hidden="true" />
            </Button>
          </div>
          <p className="field-hint">For your safety, keep conversations on Sona Matrimony until you&apos;re comfortable.</p>
        </form>
      )}
    </div>
  );
}
