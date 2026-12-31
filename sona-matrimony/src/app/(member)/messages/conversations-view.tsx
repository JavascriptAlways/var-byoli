"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Avatar, EmptyState, ErrorNotice, ListSkeleton, PageHeader } from "@/components/member/ui";
import { useConversations } from "@/lib/api/queries";
import { useMe } from "@/lib/auth/hooks";
import { formatShortTime } from "@/lib/profile/format";

export default function ConversationsView() {
  const me = useMe();
  const conversations = useConversations();

  return (
    <div className="member-stack">
      <PageHeader
        eyebrow="Conversations"
        title={
          <>
            Your <em>messages.</em>
          </>
        }
        description="You can message anyone whose interest you accepted, or who accepted yours."
      />
      {conversations.isPending ? (
        <ListSkeleton />
      ) : conversations.isError ? (
        <ErrorNotice error={conversations.error} retry={() => conversations.refetch()} />
      ) : conversations.data.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          action={
            <Button asChild>
              <Link href="/interests">See your interests</Link>
            </Button>
          }
        >
          Once an interest is accepted, open the member&apos;s profile or your interests to start a conversation.
        </EmptyState>
      ) : (
        <ul className="conversation-list">
          {conversations.data.map((c) => {
            const name = c.profile?.fullName ?? "Member";
            const mine = c.lastMessage.senderId === me.data?.id;
            return (
              <li key={c.userId}>
                <Link href={`/messages/${c.userId}`} className={c.unreadCount ? "conversation unread" : "conversation"}>
                  <Avatar name={name} photo={c.profile?.photo} size={52} />
                  <span className="conversation-text">
                    <span className="conversation-top">
                      <strong>{name}</strong>
                      <time dateTime={c.lastMessage.createdAt}>{formatShortTime(c.lastMessage.createdAt)}</time>
                    </span>
                    <span className="conversation-preview">
                      {mine ? "You: " : ""}
                      {c.lastMessage.body}
                    </span>
                  </span>
                  {c.unreadCount > 0 && (
                    <span className="nav-badge" aria-label={`${c.unreadCount} unread`}>
                      {c.unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
