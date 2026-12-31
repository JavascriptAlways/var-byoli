import type { Metadata } from "next";
import AdminView from "./admin-view";

export const metadata: Metadata = { title: "Admin | Sona Matrimony" };

export default function AdminPage() {
  return <AdminView />;
}
