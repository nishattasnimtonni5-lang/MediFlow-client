import type { Metadata } from "next";
import { AdminDoctors } from "@/components/admin/admin-doctors";

export const metadata: Metadata = {
  title: "Doctor Management | MediFlow Admin Dashboard",
};

export default function AdminDoctorsPage() {
  return <AdminDoctors />;
}
