import { Suspense } from "react";
import type { Metadata } from "next";
import { ScheduleManager } from "@/components/doctor/schedule-manager";
import { CalendarConnect } from "@/components/meet/CalendarConnect";

export const metadata: Metadata = {
  title: "Manage Schedule & Slots | MediFlow Specialist Dashboard",
};

export default function OperatorSchedulePage() {
  return (
    <div className="flex flex-col gap-4">
      {/* Google Calendar / Meet connection banner */}
      <div className="px-4 pt-4 sm:px-6 lg:px-8">
        <Suspense>
          <CalendarConnect />
        </Suspense>
      </div>
      <ScheduleManager />
    </div>
  );
}
