import type { Metadata } from "next";
import ConversationsView from "./conversations-view";

export const metadata: Metadata = { title: "Messages | Sona Matrimony" };

export default function MessagesPage() {
  return <ConversationsView />;
}
