"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CircleAlert,
  Clock,
  DollarSign,
  FileText,
  ListOrdered,
  Loader2,
  RefreshCw,
  UsersRound,
} from "lucide-react";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
  QuickLink,
} from "@/components/dashboard/dashboard-ui";
import { AvailabilityToggle } from "@/components/doctor/AvailabilityToggle";
import type { DoctorAvailabilityStatus } from "@/lib/doctors";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// API types
// ---------------------------------------------------------------------------

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface QueueAppointment {
  _id: string;
  status: string;
  date: string;
  startTime: string;
}

interface AnalyticsResponse {
  patients?: { totalUnique?: number };
  appointments?: {
    total?: number;
    byStatus?: Record<string, number>;
    potentialRevenue?: { amount?: number; currency?: string; label?: string };
  };
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

async function requestApi<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiRequestError("Cannot reach the care server.", 0);
  }
  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !payload?.success) {
    throw new ApiRequestError(
      payload?.message ?? "Something went wrong.",
      response.status,
    );
  }
  return payload.data as T;
}

async function fetchQueueAppointments(): Promise<QueueAppointment[]> {
  const data = await requestApi<QueueAppointment[]>("/api/v1/doctor/queue");
  return Array.isArray(data) ? data : [];
}

async function fetchAnalytics(): Promise<AnalyticsResponse> {
  const data = await requestApi<AnalyticsResponse>("/api/v1/doctor/analytics");
  return (data && typeof data === "object") ? data : {};
}

async function fetchAvailabilityStatus(): Promise<DoctorAvailabilityStatus> {
  const data = await requestApi<{ availabilityStatus?: DoctorAvailabilityStatus }>(
    "/api/v1/doctor/availability",
  );
  return data?.availabilityStatus ?? "Offline";
}

function formatCurrency(amount: number, currency = "usd"): string {
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: 0,
  }).format(amount);
}

// ---------------------------------------------------------------------------
// Overview component
// ---------------------------------------------------------------------------

export function OperatorOverview() {
  const [queue, setQueue] = useState<QueueAppointment[] | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [availabilityStatus, setAvailabilityStatus] =
    useState<DoctorAvailabilityStatus>("Offline");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reqRef = useRef(0);

  const load = useCallback(() => {
    const id = ++reqRef.current;
    setLoading(true);
    setError(null);

    Promise.all([fetchQueueAppointments(), fetchAnalytics(), fetchAvailabilityStatus()])
      .then(([q, a, s]) => {
        if (id !== reqRef.current) return;
        setQueue(q);
        setAnalytics(a);
        setAvailabilityStatus(s);
      })
      .catch((err: unknown) => {
        if (id !== reqRef.current) return;
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard data.",
        );
      })
      .finally(() => {
        if (id === reqRef.current) setLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
    return () => { reqRef.current += 1; };
  }, [load]);

  // ── Derived metrics from live data ────────────────────────────────────────
  const today = new Date().toISOString().slice(0, 10);

  const totalAppointments = analytics?.appointments?.total ?? null;
  const byStatus = analytics?.appointments?.byStatus ?? {};

  const upcoming = queue
    ? queue.filter(
        (a) =>
          (a.status === "Confirmed" || a.status === "Pending") &&
          a.date >= today,
      ).length
    : null;

  const completed = byStatus["Completed"] ?? null;
  const totalRevenue = analytics?.appointments?.potentialRevenue?.amount ?? null;
  const revenueCurrency = analytics?.appointments?.potentialRevenue?.currency ?? "usd";
  const revenueLabel = analytics?.appointments?.potentialRevenue?.label ?? "Potential";

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Specialist overview"
        title="Specialist Dashboard"
        description="Your live consultation schedule, appointment statistics, and practice performance."
        actions={
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={cn("size-4", loading && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </button>
        }
      />

      {/* ── Error state ── */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-semibold">Could not load dashboard data</p>
            <p className="mt-0.5 text-xs text-red-700">{error}</p>
            <button
              type="button"
              onClick={load}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 underline underline-offset-2 hover:text-red-900"
            >
              <RefreshCw className="size-3" aria-hidden="true" />
              Try again
            </button>
          </div>
        </div>
      )}

      {/* ── Metric cards ── */}
      <section
        aria-label="Practice statistics"
        className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Total appointments"
          value={
            loading ? (
              <Loader2 className="size-5 animate-spin text-teal-600" />
            ) : (
              totalAppointments !== null
                ? totalAppointments.toLocaleString("en-US")
                : "—"
            )
          }
          detail="All appointments in your queue"
          icon={CalendarDays}
        />
        <MetricCard
          label="Upcoming consultations"
          value={
            loading ? (
              <Loader2 className="size-5 animate-spin text-teal-600" />
            ) : (
              upcoming !== null ? upcoming.toLocaleString("en-US") : "—"
            )
          }
          detail="Confirmed & pending from today onwards"
          icon={CalendarClock}
        />
        <MetricCard
          label="Completed consultations"
          value={
            loading ? (
              <Loader2 className="size-5 animate-spin text-teal-600" />
            ) : (
              completed !== null ? completed.toLocaleString("en-US") : "—"
            )
          }
          detail="Total completed consultations"
          icon={CalendarCheck}
        />
        <MetricCard
          label={`${revenueLabel} earnings`}
          value={
            loading ? (
              <Loader2 className="size-5 animate-spin text-teal-600" />
            ) : (
              totalRevenue !== null
                ? formatCurrency(totalRevenue, revenueCurrency)
                : "—"
            )
          }
          detail="Based on confirmed & completed appointments"
          icon={DollarSign}
        />
      </section>

      {/* ── Status breakdown ── */}
      {!loading && !error && Object.keys(byStatus).length > 0 && (
        <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(["Pending", "Confirmed", "In-Progress", "Completed", "Cancelled"] as const).map((status) => (
            <div
              key={status}
              className="rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-center shadow-xs"
            >
              <p className="text-2xl font-bold text-slate-900">
                {(byStatus[status] ?? 0).toLocaleString("en-US")}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{status}</p>
            </div>
          ))}
        </section>
      )}

      {/* ── Availability Toggle ── */}
      <div className="mt-6">
        <AvailabilityToggle initialStatus={availabilityStatus} />
      </div>

      {/* ── Workspace links ── */}
      <section aria-label="Workspace sections" className="mt-8">
        <h2 className="text-base font-semibold text-slate-950">
          Practice workspace
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <QuickLink
            href="/dashboard/operator/queue"
            title="Queue Management"
            description="Manage today's live patient queue, start or complete consultations, and pause or resume the queue."
            icon={ListOrdered}
            status="available"
          />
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
            status="available"
          />
          <QuickLink
            href="/dashboard/operator/prescriptions"
            title="Prescriptions"
            description="Issue digital prescriptions and attach consultation notes."
            icon={FileText}
            status="available"
          />
          <QuickLink
            href="/dashboard/operator/analytics"
            title="Analytics & Earnings"
            description="Appointment totals, status breakdowns, revenue estimates, and trends."
            icon={BarChart3}
            status="available"
          />
        </div>
      </section>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xs">
        <Clock className="mt-0.5 size-4 shrink-0 text-teal-600" aria-hidden="true" />
        <p className="leading-6">
          Doctor identity for every operation is derived from your authenticated
          session. No doctorId is ever sent from the browser.
        </p>
      </div>
    </DashboardPage>
  );
}
