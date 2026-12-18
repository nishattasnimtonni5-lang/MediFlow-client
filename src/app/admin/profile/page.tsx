import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin Profile | MediFlow",
};

export default function AdminProfilePage() {
  redirect("/dashboard/admin/profile");
}
