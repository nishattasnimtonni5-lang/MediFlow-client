import type { Metadata } from "next";
import { PatientPayments } from "@/components/patient/patient-payments";

export const metadata: Metadata = {
  title: "Payment History | MediFlow Patient Dashboard",
};

export default function PatientPaymentsPage() {
  return <PatientPayments />;
}
