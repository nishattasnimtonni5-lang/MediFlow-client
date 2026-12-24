import {
  Bookmark,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Clock,
  CreditCard,
  UserRound,
} from "lucide-react";

import {
  BackendStatusBanner,
  DashboardPage,
  MetricCard,
  PageHeading,
  QuickLink,
} from "@/components/dashboard/dashboard-ui";
import { PatientQueueTracker } from "@/components/queue/PatientQueueTracker";

export function PatientOverview() {
  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Patient overview"
        title="Patient Dashboard"
        description="Track upcoming consultations, review payment history, and manage your care from one secure workspace."
      />

      <BackendStatusBanner
        title="Appointment and payment APIs are not available yet"
        description="The MediFlow backend currently exposes doctor and slot APIs only. Overview statistics are intentionally blank rather than showing fabricated appointment or payment data."
      />

      <section aria-label="Live hospital queue" className="mt-6">
        <PatientQueueTracker />
      </section>

      <section
        aria-label="Appointment statistics"
        className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Upcoming appointments"
          value="—"
          detail="Requires the patient appointments API."
          icon={CalendarClock}
        />
        <MetricCard
          label="Completed consultations"
          value="—"
          detail="Requires the patient appointments API."
          icon={CalendarCheck}
        />
        <MetricCard
          label="Pending appointments"
          value="—"
          detail="Requires the patient appointments API."
          icon={Clock}
        />
        <MetricCard
          label="Payment records"
          value="—"
          detail="Requires the patient transactions API."
          icon={CreditCard}
        />
      </section>

      <section aria-label="Quick access" className="mt-8">
        <h2 className="text-base font-semibold text-slate-950">
          Quick access
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Open a dedicated section for consultations, payments, or your account
          details.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <QuickLink
            href="/dashboard/patient/appointments"
            title="My Appointments"
            description="Review upcoming and completed consultations, statuses, and cancellation eligibility."
            icon={CalendarDays}
            status="pending"
          />
          <QuickLink
            href="/dashboard/patient/saved-specialists"
            title="Saved Specialists"
            description="Bookmark preferred specialists and quickly book them again for follow-up care."
            icon={Bookmark}
            status="available"
          />
          <QuickLink
            href="/dashboard/patient/payments"
            title="Payment History"
            description="View patient-scoped transactions and verified receipt downloads."
            icon={CreditCard}
            status="pending"
          />
          <QuickLink
            href="/dashboard/patient/profile"
            title="Profile"
            description="View your verified patient account identity from the active session."
            icon={UserRound}
            status="available"
          />
        </div>
      </section>
    </DashboardPage>
  );
}
