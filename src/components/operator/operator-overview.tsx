import {
  BarChart3,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Clock,
  DollarSign,
  FileText,
  UsersRound,
} from "lucide-react";

import {
  BackendStatusBanner,
  DashboardPage,
  MetricCard,
  PageHeading,
  QuickLink,
} from "@/components/dashboard/dashboard-ui";

export function OperatorOverview() {
  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Specialist overview"
        title="Specialist Dashboard"
        description="Manage your consultation schedule, patients, prescriptions, and practice performance."
      />

      <BackendStatusBanner
        title="Collected earnings and feedback APIs are not available yet"
        description="Schedule, patient queue, prescription, and analytics endpoints are available. Collected payment, transaction, and patient feedback aggregation endpoints are not, so those figures remain blank rather than showing fabricated data."
      />

      <section
        aria-label="Practice statistics"
        className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Total appointments"
          value="—"
          detail="Requires the doctor appointments API."
          icon={CalendarDays}
        />
        <MetricCard
          label="Upcoming consultations"
          value="—"
          detail="Requires the doctor appointments API."
          icon={CalendarClock}
        />
        <MetricCard
          label="Completed consultations"
          value="—"
          detail="Requires the doctor appointments API."
          icon={CalendarCheck}
        />
        <MetricCard
          label="Earnings overview"
          value="—"
          detail="Requires doctor-scoped transaction and aggregation APIs."
          icon={DollarSign}
        />
      </section>

      <section aria-label="Workspace sections" className="mt-8">
        <h2 className="text-base font-semibold text-slate-950">
          Practice workspace
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Schedule and slot management is fully connected to the existing slot
          API. The remaining sections open dedicated pages for their workflows.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <QuickLink
            href="/dashboard/operator/schedule"
            title="Manage Schedule & Slots"
            description="Create, edit, and delete consultation slots with overlap protection."
            icon={CalendarClock}
            status="available"
          />
          <QuickLink
            href="/dashboard/operator/patients"
            title="My Patients"
            description="Review scheduled patients, attendance, medical history, and visit progress."
            icon={UsersRound}
            status="pending"
          />
          <QuickLink
            href="/dashboard/operator/prescriptions"
            title="Prescriptions"
            description="Issue digital prescriptions and attach consultation notes."
            icon={FileText}
            status="pending"
          />
          <QuickLink
            href="/dashboard/operator/analytics"
            title="Analytics & Earnings"
            description="Review appointment totals, status breakdowns, consultation-fee estimates, and appointment trends."
            icon={BarChart3}
            status="available"
          />
        </div>
      </section>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xs">
        <Clock
          className="mt-0.5 size-4 shrink-0 text-teal-600"
          aria-hidden="true"
        />
        <p className="leading-6">
          Doctor identity for every schedule operation is derived from the
          authenticated session by the backend. The dashboard never sends a
          doctorId or userId with slot requests.
        </p>
      </div>
    </DashboardPage>
  );
}
