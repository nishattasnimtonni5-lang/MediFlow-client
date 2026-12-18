import type { Metadata } from "next";
import { AdminTransactions } from "@/components/admin/admin-transactions";

export const metadata: Metadata = {
  title: "Transaction Audit | MediFlow Admin Dashboard",
};

export default function AdminTransactionsPage() {
  return <AdminTransactions />;
}
