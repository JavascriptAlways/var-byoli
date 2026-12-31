import type { Metadata } from "next";
import MyProfileView from "./my-profile-view";

export const metadata: Metadata = { title: "My profile | Sona Matrimony" };

export default function MyProfilePage() {
  return <MyProfileView />;
}
