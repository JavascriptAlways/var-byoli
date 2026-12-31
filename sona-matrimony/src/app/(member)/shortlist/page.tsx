import type { Metadata } from "next";
import ShortlistView from "./shortlist-view";

export const metadata: Metadata = { title: "Shortlist | Sona Matrimony" };

export default function ShortlistPage() {
  return <ShortlistView />;
}
