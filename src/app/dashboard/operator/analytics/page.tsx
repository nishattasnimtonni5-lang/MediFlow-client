import type { Metadata } from "next";
import { OperatorAnalytics } from "@/components/operator/operator-analytics";

export const metadata: Metadata = {
  title: "Analytics & Earnings | MediFlow Specialist Dashboard",
};

export default function OperatorAnalyticsPage() {
  return <OperatorAnalytics />;
}
