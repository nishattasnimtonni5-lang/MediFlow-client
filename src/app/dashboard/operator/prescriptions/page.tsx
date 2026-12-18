import type { Metadata } from "next";
import { OperatorPrescriptions } from "@/components/operator/operator-prescriptions";

export const metadata: Metadata = {
  title: "Prescriptions | MediFlow Specialist Dashboard",
};

export default function OperatorPrescriptionsPage() {
  return <OperatorPrescriptions />;
}
