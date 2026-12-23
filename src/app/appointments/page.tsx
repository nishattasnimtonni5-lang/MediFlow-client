import { Suspense } from "react";
import type { Metadata } from "next";
import {
  SessionAccess,
  SessionAccessLoading,
} from "@/components/auth/session-access";
import { PatientAppointments } from "@/components/patient/patient-appointments";

export const metadata: Metadata = {
  title: "My Appointments | MediFlow",
  description:
    "Review upcoming and past MediFlow consultations, statuses, and cancellation options.",
};

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<SessionAccessLoading />}>
      <SessionAccess role="patient">
        <PatientAppointments />
      </SessionAccess>
    </Suspense>
  );
}
