import type { Metadata } from "next";
import { AdminAppointments } from "@/components/admin/admin-appointments";

export const metadata: Metadata = {
  title: "Appointments | MediFlow Admin Dashboard",
};

export default function AdminAppointmentsPage() {
  return <AdminAppointments />;
}
