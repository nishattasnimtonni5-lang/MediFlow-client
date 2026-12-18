import type { Metadata } from "next";
import { DashboardProfile } from "@/components/dashboard/dashboard-profile";

export const metadata: Metadata = {
  title: "Profile | MediFlow Specialist Dashboard",
};

export default function OperatorProfilePage() {
  return <DashboardProfile />;
}
