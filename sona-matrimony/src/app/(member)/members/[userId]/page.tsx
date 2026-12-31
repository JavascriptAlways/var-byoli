import type { Metadata } from "next";
import MemberView from "./member-view";

export const metadata: Metadata = { title: "Member profile | Sona Matrimony" };

export default function MemberPage() {
  return <MemberView />;
}
