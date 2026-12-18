import type { Metadata } from "next";
import { PatientOverview } from "@/components/patient/patient-overview";

export const metadata: Metadata = {
  title: "Patient Dashboard | MediFlow",
  description:
    "Review your appointments, payment history, and account details on MediFlow.",
};

export default function PatientDashboardPage() {
  return <PatientOverview />;
}
