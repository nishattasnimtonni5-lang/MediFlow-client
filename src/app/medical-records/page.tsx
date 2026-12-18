import type { Metadata } from "next";
import { PatientPrescriptions } from "@/components/patient/patient-prescriptions";

export const metadata: Metadata = {
  title: "Medical Records | MediFlow",
  description:
    "Access your MediFlow visit prescriptions and consultation records in one secure place.",
};

export default function MedicalRecordsPage() {
  return <PatientPrescriptions />;
}
