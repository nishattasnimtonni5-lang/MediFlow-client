import type { Metadata } from "next";
import { AdminOverview } from "@/components/admin/admin-overview";

export const metadata: Metadata = {
  title: "Admin Dashboard | MediFlow",
  description:
    "Monitor platform activity, manage accounts, and audit operations on MediFlow.",
};

export default function AdminDashboardPage() {
  return <AdminOverview />;
}
