"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Filter,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
  StatusBadge,
} from "@/components/dashboard/dashboard-ui";
import { cn } from "@/lib/utils";
import {
  APPOINTMENT_STATUSES,
  fetchAdminAppointments,
  getListErrorTitle,
  toErrorState,
  type AdminAppointment,
  type AppointmentQueryFilters,
  type AppointmentStatus,
  type ErrorState,
} from "@/lib/admin-api";
import {
  AdminListSkeleton,
  AttendanceBadge,
  EmptyState,
  ErrorPanel,
  InfoTile,
  ModeBadge,
  SuspensionBadge,
  VerificationBadge,
  formatAppointmentDate,
  formatDateTime,
  formatDuration,
  formatFee,
  formatTime,
  getInitials,
} from "@/components/admin/admin-ui";

type StatusFilter = "" | AppointmentStatus;

interface AppointmentFilters {
  date: string;
  status: StatusFilter;
}

const INITIAL_FILTERS: AppointmentFilters = {
  date: "",
  status: "",
};

function toAppointmentQuery(
  filters: AppointmentFilters,
): AppointmentQueryFilters {
  const query: AppointmentQueryFilters = {};

  if (filters.date) {
    query.date = filters.date;
  }

  if (filters.status) {
    query.status = filters.status;
  }

  return query;
}

function getListDescription(
  count: number,
  filters: AppointmentFilters,
): string {
  const label = `${count} ${count === 1 ? "appointment" : "appointments"}`;
  const qualifiers: string[] = [];

  if (filters.date) {
    qualifiers.push(`on ${formatAppointmentDate(filters.date)}`);
  }

  if (filters.status) {
    qualifiers.push(`with status ${filters.status}`);
  }

  if (qualifiers.length === 0) {
    return `${label} loaded across all doctors and patients.`;
  }

  return `${label} ${qualifiers.join(" ")}.`;
}

function AppointmentCard({
  appointment,
}: {
  appointment: AdminAppointment;
}) {
  const doctor = appointment.doctor;
  const patient = appointment.patient;
  const doctorName = doctor?.name?.trim() || "Doctor record unavailable";
  const specialization = doctor?.specialization?.trim();
  const hospital = doctor?.hospital?.trim();
  const patientName = patient?.name?.trim() || "Patient record unavailable";
  const duration = formatDuration(
    appointment.startTime,
    appointment.endTime,
  );
  const timeRange = `${formatTime(appointment.startTime)} – ${formatTime(
    appointment.endTime,
  )}`;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-semibold text-teal-700">
          {doctor?.name?.trim() ? (
            getInitials(doctor.name)
          ) : (
            <Stethoscope className="size-5" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              {doctorName}
            </h3>
            <StatusBadge status={appointment.status} />
            <AttendanceBadge attendance={appointment.attendance} />
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            {specialization || "Specialist consultation"}
            {hospital ? ` · ${hospital}` : ""}
          </p>
          <p className="mt-0.5 break-all text-xs text-slate-500">
            Doctor ID:{" "}
            <span className="font-mono text-slate-600">
              {doctor?.doctorId || appointment.doctorId || "Unavailable"}
            </span>
          </p>
        </div>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <InfoTile
          icon={CalendarDays}
          label="Appointment date"
          value={formatAppointmentDate(appointment.date)}
        />
        <InfoTile
          icon={Clock}
          label="Time"
          value={duration ? `${timeRange} · ${duration}` : timeRange}
        />
        <InfoTile
          icon={CreditCard}
          label="Consultation fee"
          value={formatFee(appointment.consultationFee)}
        />
        <InfoTile
          icon={MapPin}
          label="Mode"
          value={<ModeBadge mode={appointment.mode} />}
        />
      </dl>

      <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 lg:grid-cols-2">
        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Doctor
          </h4>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-800">
              {doctorName}
            </span>
            {doctor && (
              <VerificationBadge isVerified={doctor.isVerified} />
            )}
            {doctor && <SuspensionBadge isSuspended={doctor.isSuspended} />}
          </div>
          <p className="mt-1.5 text-xs leading-5 text-slate-500">
            {specialization || "Specialization unavailable"}
            {hospital ? ` · ${hospital}` : ""}
          </p>
          <p className="mt-1 break-all text-xs text-slate-500">
            Doctor record:{" "}
            <span className="font-mono text-slate-600">
              {doctor?._id || "Unavailable"}
            </span>
          </p>
        </section>

        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Patient
          </h4>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-800">
              {patientName}
            </span>
          </div>
          <p className="mt-1.5 break-all text-xs leading-5 text-slate-500">
            {patient?.email?.trim() || "Email unavailable"}
          </p>
          <p className="mt-1 break-all text-xs text-slate-500">
            Patient record:{" "}
            <span className="font-mono text-slate-600">
              {patient?._id || "Unavailable"}
            </span>
          </p>
        </section>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <span>
          {appointment.attendanceMarkedAt
            ? `Attendance marked ${formatDateTime(
                appointment.attendanceMarkedAt,
              )}`
            : "Attendance not marked yet"}
        </span>
        {appointment.cancelledAt && (
          <span>Cancelled {formatDateTime(appointment.cancelledAt)}</span>
        )}
        {appointment.createdAt && (
          <span>Booked {formatDateTime(appointment.createdAt)}</span>
        )}
      </div>

      <p className="mt-3 break-all border-t border-slate-100 pt-3 text-xs text-slate-500">
        Appointment ID:{" "}
        <span className="font-mono text-slate-600">{appointment._id}</span>
      </p>
    </article>
  );
}

export function AdminAppointments() {
  const [filters, setFilters] = useState<AppointmentFilters>(INITIAL_FILTERS);

  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [listError, setListError] = useState<ErrorState | null>(null);

  const listRequestIdRef = useRef(0);

  const loadAppointments = useCallback(
    async (nextFilters: AppointmentFilters, showLoading = true) => {
      const requestId = ++listRequestIdRef.current;

      try {
        const data = await fetchAdminAppointments(
          toAppointmentQuery(nextFilters),
        );

        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setAppointments(data);
        setListError(null);
        setHasLoaded(true);
      } catch (error) {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setAppointments([]);
        setListError(
          toErrorState(
            error,
            "Your session has expired. Please sign in again to view appointments.",
          ),
        );
        setHasLoaded(true);
      } finally {
        if (requestId === listRequestIdRef.current && showLoading) {
          setIsLoadingList(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const requestId = ++listRequestIdRef.current;

    fetchAdminAppointments(toAppointmentQuery(INITIAL_FILTERS))
      .then((data) => {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setAppointments(data);
        setListError(null);
        setHasLoaded(true);
      })
      .catch((error: unknown) => {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setAppointments([]);
        setListError(
          toErrorState(
            error,
            "Your session has expired. Please sign in again to view appointments.",
          ),
        );
        setHasLoaded(true);
      })
      .finally(() => {
        if (requestId === listRequestIdRef.current) {
          setIsLoadingList(false);
        }
      });

    return () => {
      listRequestIdRef.current += 1;
    };
  }, []);

  function applyFilters(next: AppointmentFilters) {
    if (next.date === filters.date && next.status === filters.status) {
      return;
    }

    setFilters(next);
    setAppointments([]);
    setIsLoadingList(true);
    setListError(null);
    void loadAppointments(next, true);
  }

  function handleClearFilters() {
    applyFilters(INITIAL_FILTERS);
  }

  function handleRefresh() {
    if (isLoadingList) {
      return;
    }

    setIsLoadingList(true);
    setListError(null);
    void loadAppointments(filters, true);
  }

  const hasActiveFilters = Boolean(filters.date || filters.status);
  const pendingCount = appointments.filter(
    (appointment) => appointment.status === "Pending",
  ).length;
  const confirmedCount = appointments.filter(
    (appointment) => appointment.status === "Confirmed",
  ).length;
  const completedCount = appointments.filter(
    (appointment) => appointment.status === "Completed",
  ).length;

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Operations"
        title="Appointments"
        description="Review appointments across all doctors and patients with date and status filters."
        actions={
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleRefresh}
            disabled={isLoadingList}
          >
            <RefreshCw
              className={cn("size-4", isLoadingList && "animate-spin")}
              aria-hidden="true"
            />
            {isLoadingList
              ? hasLoaded
                ? "Refreshing..."
                : "Loading..."
              : "Refresh"}
          </Button>
        }
      />

      <Card className="mb-6 gap-0 shadow-xs">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="size-4 text-teal-600" aria-hidden="true" />
            Appointment filters
          </CardTitle>
          <CardDescription>
            Filter platform-wide appointments by appointment date and status.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="admin-appointment-date"
                  className="text-xs font-medium text-slate-600"
                >
                  Appointment date
                </Label>
                <Input
                  id="admin-appointment-date"
                  type="date"
                  value={filters.date}
                  onChange={(event) =>
                    applyFilters({ ...filters, date: event.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="admin-appointment-status"
                  className="text-xs font-medium text-slate-600"
                >
                  Appointment status
                </Label>
                <select
                  id="admin-appointment-status"
                  value={filters.status}
                  onChange={(event) =>
                    applyFilters({
                      ...filters,
                      status: event.target.value as StatusFilter,
                    })
                  }
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 md:text-sm dark:bg-input/30"
                >
                  <option value="">All statuses</option>
                  {APPOINTMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={handleClearFilters}
              >
                <X className="size-4" aria-hidden="true" />
                Clear filters
              </Button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
            <span className="font-medium text-slate-600">
              Supported statuses:
            </span>
            {APPOINTMENT_STATUSES.map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </div>
        </CardContent>
      </Card>

      {hasLoaded && listError ? (
        <ErrorPanel
          title={getListErrorTitle(listError, "Unable to load appointments")}
          error={listError}
          onRetry={handleRefresh}
        />
      ) : !hasLoaded ||
        (isLoadingList && appointments.length === 0) ? (
        <AdminListSkeleton label="Loading appointments..." />
      ) : (
        <>
          <section
            aria-label="Appointment summary"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Appointments shown"
              value={appointments.length}
              detail="Matching the current filters"
              icon={CalendarDays}
            />
            <MetricCard
              label="Pending"
              value={pendingCount}
              detail="Awaiting confirmation in this result set"
              icon={Clock}
            />
            <MetricCard
              label="Confirmed"
              value={confirmedCount}
              detail="Confirmed appointments in this result set"
              icon={ShieldCheck}
            />
            <MetricCard
              label="Completed"
              value={completedCount}
              detail="Completed consultations in this result set"
              icon={CheckCircle2}
            />
          </section>

          <div className="mt-6">
            {appointments.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title={
                  hasActiveFilters
                    ? "No appointments match these filters"
                    : "No appointments found"
                }
                description={
                  hasActiveFilters
                    ? "Try a different appointment date or status, or clear the filters to view all appointments."
                    : "Booked appointments will appear here once they are created."
                }
                actionLabel={hasActiveFilters ? "Clear filters" : undefined}
                onAction={hasActiveFilters ? handleClearFilters : undefined}
              />
            ) : (
              <Card className="gap-0 shadow-xs">
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarDays
                      className="size-4 text-teal-600"
                      aria-hidden="true"
                    />
                    All appointments
                  </CardTitle>
                  <CardDescription>
                    {getListDescription(appointments.length, filters)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {appointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment._id}
                      appointment={appointment}
                    />
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xs">
        <UserRound
          className="mt-0.5 size-4 shrink-0 text-teal-600"
          aria-hidden="true"
        />
        <p className="leading-6">
          Appointment records are loaded from the administrator-only endpoint
          with doctor and patient summaries. This admin view is read-only;
          consultation and status changes are handled through doctor and
          patient workflows.
        </p>
      </div>
    </DashboardPage>
  );
}
