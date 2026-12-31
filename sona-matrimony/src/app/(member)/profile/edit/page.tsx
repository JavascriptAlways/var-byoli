import type { Metadata } from "next";
import ProfileWizard from "./profile-wizard";

export const metadata: Metadata = { title: "Your profile | Sona Matrimony" };

export default function EditProfilePage() {
  return <ProfileWizard />;
}
