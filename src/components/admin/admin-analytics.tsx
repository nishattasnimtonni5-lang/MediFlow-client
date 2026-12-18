"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  DollarSign,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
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
import {
  APPOINTMENT_STATUSES,
  fetchAdminAnalytics,
  getListErrorTitle,
  toErrorState,
  type AdminAnalyticsResponse,
  type AppointmentStatus,
  type ErrorState,
} from "@/lib/admin-api";
import {
  AdminListSkeleton,
  ErrorPanel,
  formatDateTime,
  formatFee,
} from "@/components/admin/admin-ui";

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

const STATUS_BAR_COLORS: Record<AppointmentStatus, string> = {
  Pending: "bg-amber-500",
  Confirmed: "bg-teal-500",
  "In-Progress": "bg-sky-500",
  Completed: "bg-emerald-500",
  Cancelled: "bg-red-500",
};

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

function AppointmentStatusBreakdown({
  byStatus,
  total,
}: {
  byStatus: AdminAnalyticsResponse["appointments"]["byStatus"];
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
            ? "No appointments have been recorded yet."
            : `${total} total ${
                total === 1 ? "appointment" : "appointments"
              } grouped by current status.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 pt-4">
        {APPOINTMENT_STATUSES.map((status) => {
          const count = byStatus[status];
          const percent = denominator > 0 ? (count / denominator) * 100 : 0;
          const width = maxCount > 0 ? (count / maxCount) * 100 : 0;

          return (
            <div
              key={status}
              className="rounded-lg border border-slate-100 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={status} />
                <span className="text-sm font-semibold tabular-nums text-slate-900">
                  {count}
                  <span className="ml-1 text-xs font-normal text-slate-500">
                    ({percent.toFixed(1)}%)
                  </span>
                </span>
              </div>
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
      </CardContent>
    </Card>
  );
}

function PopularSpecializations({
  items,
}: {
  items: AdminAnalyticsResponse["popularSpecializations"];
}) {
  const maxAppointments = items.reduce(
    (highest, item) => Math.max(highest, item.appointmentCount),
    0,
  );

  return (
    <Card className="gap-0 shadow-xs">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingUp className="size-4 text-teal-600" aria-hidden="true" />
          Popular doctor specializations
        </CardTitle>
        <CardDescription>
          Specializations ranked by appointment activity, with registered
          doctor counts.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
            <Stethoscope
              className="mx-auto size-5 text-slate-400"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-medium text-slate-700">
              No specialization data available yet
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Specializations appear here once doctors are registered.
            </p>
          </div>
        ) : (
          <ol className="space-y-3">
            {items.map((item, index) => {
              const width =
                maxAppointments > 0
                  ? (item.appointmentCount / maxAppointments) * 100
                  : 0;

              return (
                <li
                  key={item.specialization}
                  className="rounded-lg border border-slate-100 p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-700">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.specialization}
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-slate-500">
                        {item.doctorCount}{" "}
                        {item.doctorCount === 1 ? "doctor" : "doctors"} ·{" "}
                        {item.appointmentCount}{" "}
                        {item.appointmentCount === 1
                          ? "appointment"
                          : "appointments"}
                      </p>
                    </div>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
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
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

export function AdminAnalytics() {
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);

  const requestIdRef = useRef(0);

  const loadAnalytics = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      const data = await fetchAdminAnalytics();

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
      setError(
        toErrorState(
          caughtError,
          "Your session has expired. Please sign in again to view analytics.",
        ),
      );
      setHasLoaded(true);
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    fetchAdminAnalytics()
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
        setError(
          toErrorState(
            caughtError,
            "Your session has expired. Please sign in again to view analytics.",
          ),
        );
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

  const dailyItems: ChartDatum[] = (analytics?.appointmentStatistics.daily ?? []).map(
    (row) => ({
      key: `daily-${row.date}`,
      label: formatShortDate(row.date),
      value: row.total,
    }),
  );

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

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Insights"
        title="Analytics"
        description="Review registered user counts, appointment activity, consultation-fee estimates, and specialty trends."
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
        <AdminListSkeleton label="Loading analytics..." rows={3} />
      ) : error || !analytics ? (
        <ErrorPanel
          title={getListErrorTitle(
            error ?? {
              status: 500,
              message: "The server returned an invalid analytics response.",
            },
            "Unable to load analytics",
          )}
          error={
            error ?? {
              status: 500,
              message: "The server returned an invalid analytics response.",
            }
          }
          onRetry={handleRefresh}
        />
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 shadow-xs">
            <span>Generated {formatDateTime(analytics.generatedAt)}</span>
            <span aria-hidden="true">•</span>
            <span>
              Read-only aggregate data from the administrator-only analytics
              endpoint.
            </span>
          </div>

          <section
            aria-label="Platform totals"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Registered patients"
              value={analytics.patients.totalRegistered}
              detail="Patient accounts registered on the platform"
              icon={UsersRound}
            />
            <MetricCard
              label="Registered doctors"
              value={analytics.doctors.totalRegistered}
              detail={`${analytics.doctors.verified} verified · ${analytics.doctors.suspended} suspended`}
              icon={Stethoscope}
            />
            <MetricCard
              label="Total appointments"
              value={analytics.appointments.total}
              detail="Recorded across all appointment statuses"
              icon={CalendarDays}
            />
            <MetricCard
              label="Potential consultation-fee revenue"
              value={formatFee(analytics.appointments.potentialRevenue.amount)}
              detail="Potential fees only — not actual collected revenue"
              icon={DollarSign}
            />
          </section>

          <section
            aria-label="Potential consultation-fee revenue"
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
                    Potential consultation-fee revenue — NOT actual collected
                    revenue
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-amber-900/80">
                    {analytics.appointments.potentialRevenue.label.trim() ||
                      "Calculated by summing consultation fees across all recorded appointments."}{" "}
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

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <AppointmentStatusBreakdown
              byStatus={analytics.appointments.byStatus}
              total={analytics.appointments.total}
            />
            <PopularSpecializations
              items={analytics.popularSpecializations}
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
                Daily, weekly, and monthly appointment counts based on recorded
                appointment dates.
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
