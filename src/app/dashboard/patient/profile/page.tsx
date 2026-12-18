import type { Metadata } from "next";
import { DashboardProfile } from "@/components/dashboard/dashboard-profile";

export const metadata: Metadata = {
  title: "Profile | MediFlow Patient Dashboard",
};

export default function PatientProfilePage() {
  return <DashboardProfile />;
}
