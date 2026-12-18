import type { Metadata } from "next";
import { AdminVerification } from "@/components/admin/admin-verification";

export const metadata: Metadata = {
  title: "Doctor Verification | MediFlow Admin Dashboard",
};

export default function AdminVerificationPage() {
  return <AdminVerification />;
}
