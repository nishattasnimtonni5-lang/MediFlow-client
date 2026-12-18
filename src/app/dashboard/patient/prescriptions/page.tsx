import type { Metadata } from "next";
import { PatientPrescriptions } from "@/components/patient/patient-prescriptions";

export const metadata: Metadata = {
  title: "My Prescriptions | MediFlow Patient Dashboard",
};

export default function PatientPrescriptionsPage() {
  return <PatientPrescriptions />;
}
