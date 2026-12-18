"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  CircleAlert,
  DollarSign,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
  StatusBadge,
} from "@/components/dashboard/dashboard-ui";
import { cn } from "@/lib/utils";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const APPOINTMENT_STATUSES = [
  "Pending",
  "Confirmed",
  "In-Progress",
  "Completed",
  "Cancelled",
] as const;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

const STATUS_BAR_COLORS: Record<AppointmentStatus, string> = {
  Pending: "bg-amber-500",
  Confirmed: "bg-teal-500",
  "In-Progress": "bg-sky-500",
  Completed: "bg-emerald-500",
  Cancelled: "bg-red-500",
};

interface DailyStat {
  date: string;
  total: number;
}

interface WeeklyStat {
  year: number;
  week: number;
  total: number;
}

interface MonthlyStat {
  month: string;
  total: number;
}

interface DoctorAnalyticsResponse {
  generatedAt: string;
  patients: {
    totalUnique: number;
  };
  appointments: {
    total: number;
    byStatus: Record<AppointmentStatus, number>;
    potentialRevenue: {
      amount: number;
      label: string;
      isActualCollectedRevenue: false;
    };
  };
  appointmentStatistics: {
    daily: DailyStat[];
    weekly: WeeklyStat[];
    monthly: MonthlyStat[];
  };
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface ErrorState {
  status: number;
  message: string;
}

class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toFiniteNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function toStringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function formatFee(value: number): string {
  if (!Number.isFinite(value)) {
    return "Unavailable";
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatShortDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return value || "Unknown date";
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) {
    return value;
  }

  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function formatMonth(value: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);

  if (!match) {
    return value || "Unknown month";
  }

  const year = Number(match[1]);
  const month = Number(match[2]);

  if (month < 1 || month > 12) {
    return value;
  }

  return `${MONTHS[month - 1]} ${year}`;
}

function formatWeekLabel(year: number, week: number): string {
  return `Week ${week}, ${year}`;
}

function toErrorState(error: unknown): ErrorState {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) {
      return {
        status: 401,
        message:
          "Your session has expired. Please sign in again to view practice analytics.",
      };
    }

    return { status: error.status, message: error.message };
  }

  if (error instanceof Error && error.message.trim()) {
    return { status: 0, message: error.message };
  }

  return {
    status: 0,
    message: "Something went wrong. Please try again.",
  };
}

function getAnalyticsErrorTitle(error: ErrorState): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Doctor access required";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return "Unable to load analytics";
}

async function requestApi<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiRequestError(
      "Unable to reach the care server. Check your connection and try again.",
      0,
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | null;

  if (!response.ok || !payload?.success) {
    const message =
      typeof payload?.message === "string" && payload.message.trim().length > 0
        ? payload.message.trim()
        : "Something went wrong. Please try again.";

    throw new ApiRequestError(message, response.status);
  }

  return payload.data as T;
}

async function fetchDoctorAnalytics(): Promise<DoctorAnalyticsResponse> {
  const data = await requestApi<unknown>("/api/v1/doctor/analytics");

  if (!isRecord(data)) {
    throw new ApiRequestError(
      "The server returned an invalid analytics response.",
      500,
    );
  }

  const patients = isRecord(data.patients) ? data.patients : null;
  const appointments = isRecord(data.appointments) ? data.appointments : null;
  const potentialRevenue =
    appointments && isRecord(appointments.potentialRevenue)
      ? appointments.potentialRevenue
      : null;

  if (!patients || !appointments || !potentialRevenue) {
    throw new ApiRequestError(
      "The server returned an invalid analytics response.",
      500,
    );
  }

  const rawByStatus = isRecord(appointments.byStatus)
    ? appointments.byStatus
    : {};

  const byStatus = APPOINTMENT_STATUSES.reduce(
    (counts, status) => {
      counts[status] = toFiniteNumber(rawByStatus[status]);
      return counts;
    },
    {} as Record<AppointmentStatus, number>,
  );

  const statistics = isRecord(data.appointmentStatistics)
    ? data.appointmentStatistics
    : {};

  const daily = Array.isArray(statistics.daily)
    ? statistics.daily
        .filter((row): row is Record<string, unknown> => isRecord(row))
        .map((row) => ({
          date: toStringValue(row.date),
          total: toFiniteNumber(row.total),
        }))
        .filter((row) => row.date.length > 0)
    : [];

  const weekly = Array.isArray(statistics.weekly)
    ? statistics.weekly
        .filter((row): row is Record<string, unknown> => isRecord(row))
        .map((row) => ({
          year: toFiniteNumber(row.year),
          week: toFiniteNumber(row.week),
          total: toFiniteNumber(row.total),
        }))
    : [];

  const monthly = Array.isArray(statistics.monthly)
    ? statistics.monthly
        .filter((row): row is Record<string, unknown> => isRecord(row))
        .map((row) => ({
          month: toStringValue(row.month),
          total: toFiniteNumber(row.total),
        }))
        .filter((row) => row.month.length > 0)
    : [];

  return {
    generatedAt: toStringValue(data.generatedAt),
    patients: {
      totalUnique: toFiniteNumber(patients.totalUnique),
    },
    appointments: {
      total: toFiniteNumber(appointments.total),
      byStatus,
      potentialRevenue: {
        amount: toFiniteNumber(potentialRevenue.amount),
        label: toStringValue(potentialRevenue.label),
        isActualCollectedRevenue: false,
      },
    },
    appointmentStatistics: {
      daily,
      weekly,
      monthly,
    },
  };
}

function ErrorPanel({
  title,
  error,
  onRetry,
  retryLabel = "Try again",
}: {
  title: string;
  error: ErrorState;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
    >
      <div className="flex items-start gap-2">
        <CircleAlert
          className="mt-0.5 size-4 shrink-0"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="mt-0.5 break-words text-red-700">{error.message}</p>
          {(onRetry || error.status === 401) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              {onRetry && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRetry}
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  {retryLabel}
                </Button>
              )}
              {error.status === 401 && (
                <Link
                  href="/signin"
                  className="text-xs font-semibold underline underline-offset-2"
                >
                  Go to sign in
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AnalyticsLoadingSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading practice analytics...</span>

      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="h-3 w-24 rounded bg-slate-200" />
                <div className="mt-3 h-7 w-12 rounded bg-slate-200" />
              </div>
              <div className="size-10 rounded-lg bg-slate-100" />
            </div>
            <div className="mt-3 h-3 w-36 max-w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <Card className="animate-pulse gap-0 shadow-xs">
        <CardHeader className="border-b">
          <div className="h-5 w-52 rounded bg-slate-200" />
          <div className="mt-1 h-3 w-64 max-w-full rounded bg-slate-100" />
        </CardHeader>
        <CardContent className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="rounded-lg border border-slate-100 p-3"
            >
              <div className="h-5 w-20 rounded-full bg-slate-100" />
              <div className="mt-3 h-7 w-10 rounded bg-slate-200" />
              <div className="mt-3 h-2 w-full rounded-full bg-slate-100" />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <Card key={item} className="animate-pulse gap-0 shadow-xs">
            <CardHeader className="border-b">
              <div className="h-5 w-40 rounded bg-slate-200" />
              <div className="mt-1 h-3 w-52 max-w-full rounded bg-slate-100" />
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {[0, 1, 2].map((row) => (
                <div key={row} className="space-y-1.5">
                  <div className="flex justify-between gap-3">
                    <div className="h-4 w-28 rounded bg-slate-100" />
                    <div className="h-4 w-8 rounded bg-slate-200" />
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100" />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function AppointmentStatusBreakdown({
  byStatus,
  total,
}: {
  byStatus: DoctorAnalyticsResponse["appointments"]["byStatus"];
  total: number;
}) {
  const statusTotal = APPOINTMENT_STATUSES.reduce(
    (sum, status) => sum + byStatus[status],
    0,
  );
  const denominator = total > 0 ? total : statusTotal;
  const maxCount = APPOINTMENT_STATUSES.reduce(
    (highest, status) => Math.max(highest, byStatus[status]),
    0,
  );

  return (
    <Card className="gap-0 shadow-xs">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="size-4 text-teal-600" aria-hidden="true" />
          Appointment status breakdown
        </CardTitle>
        <CardDescription>
          {total === 0
            ? "No appointments have been recorded for your account yet."
            : `${total} total ${
                total === 1 ? "appointment" : "appointments"
              } assigned to your doctor account, grouped by current status.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {APPOINTMENT_STATUSES.map((status) => {
            const count = byStatus[status];
            const percent = denominator > 0 ? (count / denominator) * 100 : 0;
            const width = maxCount > 0 ? (count / maxCount) * 100 : 0;

            return (
              <div
                key={status}
                className="rounded-lg border border-slate-100 p-3"
              >
                <StatusBadge status={status} />
                <p className="mt-2.5 text-2xl font-semibold tabular-nums tracking-tight text-slate-950">
                  {count}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {percent.toFixed(1)}% of appointments
                </p>
                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                  aria-hidden="true"
                >
                  <div
                    className={cn(
                      "h-full rounded-full",
                      STATUS_BAR_COLORS[status],
                    )}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

interface ChartDatum {
  key: string;
  label: string;
  value: number;
}

function AppointmentBarChart({
  title,
  description,
  icon: Icon,
  items,
  emptyMessage,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  items: ChartDatum[];
  emptyMessage: string;
}) {
  const max = items.reduce((highest, item) => Math.max(highest, item.value), 0);

  return (
    <Card className="gap-0 shadow-xs">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="size-4 text-teal-600" aria-hidden="true" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
            <p className="text-sm font-medium text-slate-700">{emptyMessage}</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Statistics appear here after appointments are recorded.
            </p>
          </div>
        ) : (
          <ul
            role="list"
            className="max-h-80 space-y-3 overflow-y-auto pr-1"
          >
            {items.map((item) => {
              const width = max > 0 ? (item.value / max) * 100 : 0;

              return (
                <li key={item.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span
                      className="min-w-0 truncate font-medium text-slate-700"
                      title={item.label}
                    >
                      {item.label}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                      {item.value}
                    </span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-slate-100"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-teal-500"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function OperatorAnalytics() {
  const [analytics, setAnalytics] = useState<DoctorAnalyticsResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);

  const requestIdRef = useRef(0);

  const loadAnalytics = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      const data = await fetchDoctorAnalytics();

      if (requestId !== requestIdRef.current) {
        return;
      }

      setAnalytics(data);
      setError(null);
      setHasLoaded(true);
    } catch (caughtError) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setAnalytics(null);
      setError(toErrorState(caughtError));
      setHasLoaded(true);
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    fetchDoctorAnalytics()
      .then((data) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setAnalytics(data);
        setError(null);
        setHasLoaded(true);
      })
      .catch((caughtError: unknown) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setAnalytics(null);
        setError(toErrorState(caughtError));
        setHasLoaded(true);
      })
      .finally(() => {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
        }
      });

    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  function handleRefresh() {
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);
    void loadAnalytics();
  }

  const dailyItems: ChartDatum[] = (
    analytics?.appointmentStatistics.daily ?? []
  ).map((row) => ({
    key: `daily-${row.date}`,
    label: formatShortDate(row.date),
    value: row.total,
  }));

  const weeklyItems: ChartDatum[] = (
    analytics?.appointmentStatistics.weekly ?? []
  ).map((row) => ({
    key: `weekly-${row.year}-${row.week}`,
    label: formatWeekLabel(row.year, row.week),
    value: row.total,
  }));

  const monthlyItems: ChartDatum[] = (
    analytics?.appointmentStatistics.monthly ?? []
  ).map((row) => ({
    key: `monthly-${row.month}`,
    label: formatMonth(row.month),
    value: row.total,
  }));

  const fallbackError: ErrorState = {
    status: 500,
    message: "The server returned an invalid analytics response.",
  };

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Performance"
        title="Analytics & Earnings"
        description="Review appointment activity, unique patients, and potential consultation-fee estimates for your practice."
        actions={
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw
              className={cn("size-4", isLoading && "animate-spin")}
              aria-hidden="true"
            />
            {isLoading
              ? hasLoaded
                ? "Refreshing..."
                : "Loading..."
              : "Refresh"}
          </Button>
        }
      />

      {!hasLoaded ? (
        <AnalyticsLoadingSkeleton />
      ) : error || !analytics ? (
        <ErrorPanel
          title={getAnalyticsErrorTitle(error ?? fallbackError)}
          error={error ?? fallbackError}
          onRetry={handleRefresh}
        />
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 shadow-xs">
            <span>Generated {formatDateTime(analytics.generatedAt)}</span>
            <span aria-hidden="true">•</span>
            <span>
              Read-only aggregate data scoped to the doctor account verified
              from your session.
            </span>
          </div>

          <section
            aria-label="Practice totals"
            className="grid gap-4 sm:grid-cols-3"
          >
            <MetricCard
              label="Total appointments"
              value={analytics.appointments.total}
              detail="All appointments assigned to your doctor account"
              icon={CalendarDays}
            />
            <MetricCard
              label="Unique patients"
              value={analytics.patients.totalUnique}
              detail="Distinct patients booked with your account"
              icon={UsersRound}
            />
            <MetricCard
              label="Potential consultation-fee total"
              value={formatFee(analytics.appointments.potentialRevenue.amount)}
              detail="Potential fees only — not actual collected revenue"
              icon={DollarSign}
            />
          </section>

          <section
            aria-label="Potential consultation-fee total"
            className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950 shadow-xs sm:p-5"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-0.5 size-5 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-sm font-semibold">
                    Potential consultation-fee total — NOT actual collected
                    revenue
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-amber-900/80">
                    {analytics.appointments.potentialRevenue.label.trim() ||
                      "Calculated by summing consultation fees across appointments assigned to your account."}{" "}
                    This figure is a potential fee estimate only. It is not
                    actual collected revenue, payment data, or transaction data.
                  </p>
                </div>
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="text-xs font-medium uppercase tracking-wide text-amber-800">
                  Potential fees
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-amber-950">
                  {formatFee(analytics.appointments.potentialRevenue.amount)}
                </p>
              </div>
            </div>
          </section>

          <div className="mt-6">
            <AppointmentStatusBreakdown
              byStatus={analytics.appointments.byStatus}
              total={analytics.appointments.total}
            />
          </div>

          <section aria-label="Appointment statistics" className="mt-8">
            <div className="mb-4">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-950">
                <BarChart3
                  className="size-4 text-teal-600"
                  aria-hidden="true"
                />
                Appointment statistics
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Daily, weekly, and monthly appointment counts for your account
                based on recorded appointment dates.
              </p>
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
              <AppointmentBarChart
                title="Daily appointments"
                description="Appointment totals grouped by appointment date."
                icon={CalendarDays}
                items={dailyItems}
                emptyMessage="No daily appointment statistics available"
              />
              <AppointmentBarChart
                title="Weekly appointments"
                description="Appointment totals grouped by ISO week and year."
                icon={TrendingUp}
                items={weeklyItems}
                emptyMessage="No weekly appointment statistics available"
              />
              <AppointmentBarChart
                title="Monthly appointments"
                description="Appointment totals grouped by calendar month."
                icon={BarChart3}
                items={monthlyItems}
                emptyMessage="No monthly appointment statistics available"
              />
            </div>
          </section>
        </>
      )}
    </DashboardPage>
  );
}
