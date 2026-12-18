import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Doctor Management | MediFlow Admin",
};

export default function AdminDoctorsPage() {
  redirect("/dashboard/admin/doctors");
}
