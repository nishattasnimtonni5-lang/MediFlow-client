import type { Metadata } from "next";
import { PatientAppointments } from "@/components/patient/patient-appointments";

export const metadata: Metadata = {
  title: "My Appointments | MediFlow Patient Dashboard",
};

export default function PatientAppointmentsPage() {
  return <PatientAppointments />;
}
