import type { Metadata } from "next";
import { OperatorOverview } from "@/components/operator/operator-overview";

export const metadata: Metadata = {
  title: "Specialist Dashboard | MediFlow",
  description:
    "Manage your schedule, patients, prescriptions, and practice performance on MediFlow.",
};

export default function OperatorDashboardPage() {
  return <OperatorOverview />;
}
