import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Patient Management | MediFlow Admin",
};

export default function AdminPatientsPage() {
  redirect("/dashboard/admin/patients");
}
