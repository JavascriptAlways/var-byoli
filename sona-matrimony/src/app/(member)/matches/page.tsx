import type { Metadata } from "next";
import MatchesView from "./matches-view";

export const metadata: Metadata = { title: "Matches | Sona Matrimony" };

export default function MatchesPage() {
  return <MatchesView />;
}
