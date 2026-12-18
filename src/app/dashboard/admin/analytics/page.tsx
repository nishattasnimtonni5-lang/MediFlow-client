import type { Metadata } from "next";
import { AdminAnalytics } from "@/components/admin/admin-analytics";

export const metadata: Metadata = {
  title: "Analytics | MediFlow Admin Dashboard",
};

export default function AdminAnalyticsPage() {
  return <AdminAnalytics />;
}
