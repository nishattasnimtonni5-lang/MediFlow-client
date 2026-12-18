import type { Metadata } from "next";
import { AdminPatients } from "@/components/admin/admin-patients";

export const metadata: Metadata = {
  title: "Patient Management | MediFlow Admin Dashboard",
};

export default function AdminPatientsPage() {
  return <AdminPatients />;
}
