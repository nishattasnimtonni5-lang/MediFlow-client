import type { Metadata } from "next";
import { DoctorQueueManager } from "@/components/queue/DoctorQueueManager";

export const metadata: Metadata = {
  title: "Queue Management | MediFlow Specialist Dashboard",
  description:
    "Manage today's patient queue, start and complete consultations, skip patients, and pause or resume the queue.",
};

export default function OperatorQueuePage() {
  return <DoctorQueueManager />;
}
