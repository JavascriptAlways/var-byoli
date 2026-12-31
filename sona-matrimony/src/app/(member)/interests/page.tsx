import type { Metadata } from "next";
import InterestsView from "./interests-view";

export const metadata: Metadata = { title: "Interests | Sona Matrimony" };

export default function InterestsPage() {
  return <InterestsView />;
}
