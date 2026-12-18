import type { Metadata } from "next";
import { DashboardProfile } from "@/components/dashboard/dashboard-profile";

export const metadata: Metadata = {
  title: "Profile | MediFlow Admin Dashboard",
};

export default function AdminProfilePage() {
  return <DashboardProfile />;
}
