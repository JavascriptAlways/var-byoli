import type { Metadata } from "next";
import SearchView from "./search-view";

export const metadata: Metadata = { title: "Search | Sona Matrimony" };

export default function SearchPage() {
  return <SearchView />;
}
