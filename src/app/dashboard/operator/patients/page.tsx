import type { Metadata } from "next";
import { OperatorPatients } from "@/components/operator/operator-patients";

export const metadata: Metadata = {
  title: "My Patients | MediFlow Specialist Dashboard",
};

export default function OperatorPatientsPage() {
  return <OperatorPatients />;
}
