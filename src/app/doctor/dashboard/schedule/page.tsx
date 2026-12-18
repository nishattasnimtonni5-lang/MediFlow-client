import type { Metadata } from "next";
import { ScheduleManager } from "@/components/doctor/schedule-manager";

export const metadata: Metadata = {
  title: "Manage Schedule & Slots | MediFlow Doctor Dashboard",
  description:
    "Create, edit, and manage your consultation schedule and available slots on MediFlow.",
};

export default function DoctorSchedulePage() {
  return <ScheduleManager />;
}
