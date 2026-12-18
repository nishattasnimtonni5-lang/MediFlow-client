import type { Metadata } from "next";
import { ScheduleManager } from "@/components/doctor/schedule-manager";

export const metadata: Metadata = {
  title: "Manage Schedule & Slots | MediFlow Specialist Dashboard",
};

export default function OperatorSchedulePage() {
  return <ScheduleManager />;
}
