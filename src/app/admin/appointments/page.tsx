import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Appointment Management | MediFlow Admin",
};

export default function AdminAppointmentsPage() {
  redirect("/dashboard/admin/appointments");
}
