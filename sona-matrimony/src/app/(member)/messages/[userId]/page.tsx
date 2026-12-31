import type { Metadata } from "next";
import ThreadView from "./thread-view";

export const metadata: Metadata = { title: "Conversation | Sona Matrimony" };

export default function ThreadPage() {
  return <ThreadView />;
}
