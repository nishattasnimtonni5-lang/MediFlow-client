import type { Metadata } from "next";
import { DashboardPage, PageHeading } from "@/components/dashboard/dashboard-ui";
import { PatientQueueTracker } from "@/components/queue/PatientQueueTracker";

export const metadata: Metadata = {
  title: "Live Queue Tracker | MediFlow Patient Dashboard",
  description:
    "Track your appointment token, patients ahead, and estimated waiting time in real time.",
};

export default function PatientQueuePage() {
  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Live queue"
        title="My Queue Tracker"
        description="Follow your token and queue progress in real time. Only queues for your own appointments are shown."
      />
      <PatientQueueTracker showHeading={false} />
    </DashboardPage>
  );
}
