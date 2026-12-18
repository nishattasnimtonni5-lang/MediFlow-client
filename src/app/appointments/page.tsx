import type { Metadata } from "next";
import { PatientAppointments } from "@/components/patient/patient-appointments";

export const metadata: Metadata = {
  title: "My Appointments | MediFlow",
  description:
    "Review upcoming and past MediFlow consultations, statuses, and cancellation options.",
};

export default function AppointmentsPage() {
  return <PatientAppointments />;
}
