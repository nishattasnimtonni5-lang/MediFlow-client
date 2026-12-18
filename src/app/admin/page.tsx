import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin Dashboard | MediFlow",
  description: "MediFlow administrator overview and operations.",
};

export default function AdminDashboardPage() {
  redirect("/dashboard/admin");
}
