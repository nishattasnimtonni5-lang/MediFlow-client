"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock,
  CreditCard,
  Filter,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UsersRound,
  Video,
  X,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
  StatusBadge,
} from "@/components/dashboard/dashboard-ui";
import { cn } from "@/lib/utils";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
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

const APPOINTMENT_STATUSES = [
  "Pending",
  "Confirmed",
  "In-Progress",
  "Completed",
  "Cancelled",
] as const;

type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
type StatusFilter = "" | AppointmentStatus;

type AttendanceMark = "Present" | "Absent";
type AttendanceStatus = "Pending" | AttendanceMark;

type AppointmentMode = "In-Person" | "Online";
type NextStatus = "In-Progress" | "Completed";

interface QueuePatient {
  _id: string;
  name: string;
}

interface QueueAppointment {
  _id: string;
  patient: QueuePatient | null;
  doctorId: string;
  slot?: string | null;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: AppointmentMode;
  status: AppointmentStatus;
  attendance: AttendanceStatus;
  attendanceMarkedAt?: string;
  meetLink?: string | null;
  cancelledAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface QueueFilters {
  date: string;
  status: StatusFilter;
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

interface MutationErrorState {
  appointmentId: string;
  error: ErrorState;
}

type PendingMutation =
  | { appointmentId: string; type: "status" }
  | {
      appointmentId: string;
      type: "attendance";
      attendance: AttendanceMark;
    };

const INITIAL_FILTERS: QueueFilters = {
  date: "",
  status: "",
};

class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

function formatDate(value: string): string {
  if (!DATE_PATTERN.test(value)) {
    return value;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[month - 1]} ${day}, ${year}`;
}

function formatTime(value: string): string {
  if (!TIME_PATTERN.test(value)) {
    return value;
  }

  const [hour, minute] = value.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;

  return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
}

function formatFee(value: number): string {
  if (!Number.isFinite(value)) {
    return "Unavailable";
  }

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatDuration(startTime: string, endTime: string): string {
  if (!TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime)) {
    return "";
  }

  const minutes = Math.max(
    0,
    timeToMinutes(endTime) - timeToMinutes(startTime),
  );

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes === 0
    ? `${hours}h`
    : `${hours}h ${remainingMinutes}m`;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return parts[0]?.slice(0, 2).toUpperCase() ?? "PT";
}

function getNextStatus(status: AppointmentStatus): NextStatus | null {
  if (status === "Pending") {
    return "In-Progress";
  }

  if (status === "In-Progress") {
    return "Completed";
  }

  return null;
}

function getStatusGuidance(status: AppointmentStatus): string {
  switch (status) {
    case "Pending":
      return "Move to In-Progress when the consultation begins.";
    case "In-Progress":
      return "Mark Completed when the consultation is finished.";
    case "Confirmed":
      return "Status progression is available for Pending and In-Progress appointments.";
    case "Completed":
      return "This consultation is completed.";
    case "Cancelled":
      return "This appointment was cancelled.";
  }
}

function getQueueDescription(
  count: number,
  filters: QueueFilters,
): string {
  const countLabel = `${count} ${count === 1 ? "appointment" : "appointments"}`;
  const qualifiers: string[] = [];

  if (filters.date) {
    qualifiers.push(`on ${formatDate(filters.date)}`);
  }

  if (filters.status) {
    qualifiers.push(`with status ${filters.status}`);
  }

  if (qualifiers.length === 0) {
    return `${countLabel} assigned to your doctor account.`;
  }

  return `${countLabel} ${qualifiers.join(" ")}.`;
}

function toErrorState(error: unknown): ErrorState {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) {
      return {
        status: 401,
        message:
          "Your session has expired. Please sign in again to manage your patient queue.",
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

function getQueueErrorTitle(error: ErrorState): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Doctor access required";
  }

  if (error.status === 400) {
    return "Invalid filter";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return "Unable to load patient queue";
}

function getMutationErrorTitle(error: ErrorState): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Access denied";
  }

  if (error.status === 400) {
    return "Invalid request";
  }

  if (error.status === 404) {
    return "Appointment not found";
  }

  if (error.status === 409) {
    return "Update not allowed";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return "Unable to update appointment";
}

async function requestApi<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, {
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

async function fetchDoctorQueue(
  filters: QueueFilters,
): Promise<QueueAppointment[]> {
  const params = new URLSearchParams();

  if (filters.date) {
    params.set("date", filters.date);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  const query = params.toString();
  const data = await requestApi<QueueAppointment[]>(
    `/api/v1/doctor/queue${query ? `?${query}` : ""}`,
  );

  return Array.isArray(data) ? data : [];
}

function assertQueueAppointment(
  data: QueueAppointment | undefined,
): QueueAppointment {
  if (!data || typeof data !== "object" || typeof data._id !== "string") {
    throw new ApiRequestError(
      "The server returned an invalid appointment response.",
      500,
    );
  }

  return data;
}

async function updateQueueAppointmentStatus(
  appointmentId: string,
  status: NextStatus,
): Promise<QueueAppointment> {
  const data = await requestApi<QueueAppointment>(
    `/api/v1/doctor/queue/${encodeURIComponent(appointmentId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );

  return assertQueueAppointment(data);
}

async function updateQueueAppointmentAttendance(
  appointmentId: string,
  attendance: AttendanceMark,
): Promise<QueueAppointment> {
  const data = await requestApi<QueueAppointment>(
    `/api/v1/doctor/queue/${encodeURIComponent(appointmentId)}/attendance`,
    {
      method: "PATCH",
      body: JSON.stringify({ attendance }),
    },
  );

  return assertQueueAppointment(data);
}

function ModeBadge({ mode }: { mode: AppointmentMode }) {
  const isOnline = mode === "Online";
  const Icon = isOnline ? Video : MapPin;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        isOnline
          ? "bg-sky-50 text-sky-700 ring-sky-200"
          : "bg-teal-50 text-teal-700 ring-teal-200",
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {mode}
    </span>
  );
}

function AttendanceBadge({
  attendance,
}: {
  attendance: AttendanceStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        attendance === "Present"
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : attendance === "Absent"
            ? "bg-red-50 text-red-700 ring-red-200"
            : "bg-amber-50 text-amber-700 ring-amber-200",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      Attendance: {attendance}
    </span>
  );
}

function InfoTile({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-teal-600"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-slate-800">
          {value}
        </dd>
      </div>
    </div>
  );
}

function ErrorPanel({
  title,
  error,
  onRetry,
  retryLabel = "Try again",
  onDismiss,
  compact = false,
}: {
  title: string;
  error: ErrorState;
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
  compact?: boolean;
}) {
  const isWarning = error.status === 409 || error.status === 400;

  return (
    <div
      role="alert"
      className={cn(
        "rounded-lg border p-4 text-sm",
        isWarning
          ? "border-amber-200 bg-amber-50 text-amber-950"
          : "border-red-200 bg-red-50 text-red-800",
        compact && "p-3",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="font-semibold">{title}</p>
            <p
              className={cn(
                "mt-0.5 break-words",
                isWarning ? "text-amber-900" : "text-red-700",
              )}
            >
              {error.message}
            </p>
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
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className={cn(
              "rounded-md p-1 transition-colors",
              isWarning ? "hover:bg-amber-100" : "hover:bg-red-100",
            )}
            aria-label="Dismiss error"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

interface QueueAppointmentCardProps {
  appointment: QueueAppointment;
  pendingMutation: PendingMutation | null;
  actionsDisabled: boolean;
  mutationError: ErrorState | null;
  onUpdateStatus: (nextStatus: NextStatus) => void;
  onUpdateAttendance: (attendance: AttendanceMark) => void;
  onDismissMutationError: () => void;
}

function QueueAppointmentCard({
  appointment,
  pendingMutation,
  actionsDisabled,
  mutationError,
  onUpdateStatus,
  onUpdateAttendance,
  onDismissMutationError,
}: QueueAppointmentCardProps) {
  const patient = appointment.patient;
  const patientName = patient?.name?.trim() || "Patient record unavailable";
  const hasPatientName = Boolean(patient?.name?.trim());
  const nextStatus = getNextStatus(appointment.status);
  const duration = formatDuration(appointment.startTime, appointment.endTime);
  const timeRange = `${formatTime(appointment.startTime)} – ${formatTime(
    appointment.endTime,
  )}`;
  const isUpdatingStatus = pendingMutation?.type === "status";
  const isUpdatingPresent =
    pendingMutation?.type === "attendance" &&
    pendingMutation.attendance === "Present";
  const isUpdatingAbsent =
    pendingMutation?.type === "attendance" &&
    pendingMutation.attendance === "Absent";
  const isPresent = appointment.attendance === "Present";
  const isAbsent = appointment.attendance === "Absent";

  return (
    <article
      aria-busy={Boolean(pendingMutation)}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-semibold text-teal-700">
            {hasPatientName ? (
              getInitials(patientName)
            ) : (
              <UsersRound className="size-5" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                {patientName}
              </h3>
              <StatusBadge status={appointment.status} />
              <AttendanceBadge attendance={appointment.attendance} />
            </div>
            <p className="mt-1 break-all text-xs text-slate-500">
              Patient ID:{" "}
              <span className="font-mono text-slate-600">
                {patient?._id || "Unavailable"}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {nextStatus ? (
            <Button
              type="button"
              size="sm"
              onClick={() => onUpdateStatus(nextStatus)}
              disabled={actionsDisabled}
            >
              {isUpdatingStatus ? (
                <Loader2
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : nextStatus === "Completed" ? (
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5" aria-hidden="true" />
              )}
              {isUpdatingStatus
                ? nextStatus === "In-Progress"
                  ? "Starting..."
                  : "Completing..."
                : nextStatus === "In-Progress"
                  ? "Move to In-Progress"
                  : "Mark Completed"}
            </Button>
          ) : null}
        </div>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <InfoTile
          icon={CalendarDays}
          label="Date"
          value={formatDate(appointment.date)}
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
          icon={appointment.mode === "Online" ? Video : MapPin}
          label="Mode"
          value={<ModeBadge mode={appointment.mode} />}
        />
      </dl>

      {/* Join Meeting — Online confirmed appointments */}
      {appointment.mode === "Online" &&
        appointment.meetLink &&
        (appointment.status === "Confirmed" || appointment.status === "In-Progress") && (
          <div className="mt-3">
            <a
              href={appointment.meetLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
            >
              <Video className="size-4" aria-hidden="true" />
              Join Google Meet
            </a>
          </div>
        )}

      {appointment.mode === "Online" &&
        !appointment.meetLink &&
        (appointment.status === "Confirmed" || appointment.status === "In-Progress") && (
          <p className="mt-2 text-xs text-amber-700">
            Connect Google Calendar in your profile to auto-generate Meet links for Online appointments.
          </p>
        )}

      <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Visit progress
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={appointment.status} />
            <p className="text-xs leading-5 text-slate-500">
              {getStatusGuidance(appointment.status)}
            </p>
          </div>
          {appointment.status === "Cancelled" && appointment.cancelledAt && (
            <p className="mt-1 text-xs text-slate-500">
              Cancelled {formatDateTime(appointment.cancelledAt)}
            </p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Attendance
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={isPresent ? "default" : "outline"}
              onClick={() => onUpdateAttendance("Present")}
              disabled={actionsDisabled}
              aria-pressed={isPresent}
            >
              {isUpdatingPresent ? (
                <Loader2
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <UserCheck className="size-3.5" aria-hidden="true" />
              )}
              Present
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isAbsent ? "destructive" : "outline"}
              onClick={() => onUpdateAttendance("Absent")}
              disabled={actionsDisabled}
              aria-pressed={isAbsent}
            >
              {isUpdatingAbsent ? (
                <Loader2
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <X className="size-3.5" aria-hidden="true" />
              )}
              Absent
            </Button>
          </div>
          {appointment.attendanceMarkedAt && (
            <p className="mt-1.5 text-xs text-slate-500">
              Last marked {formatDateTime(appointment.attendanceMarkedAt)}
            </p>
          )}
        </div>
      </div>

      <p className="mt-3 break-all border-t border-slate-100 pt-3 text-xs text-slate-500">
        Appointment ID:{" "}
        <span className="font-mono text-slate-600">{appointment._id}</span>
      </p>

      {mutationError && (
        <div className="mt-4">
          <ErrorPanel
            compact
            title={getMutationErrorTitle(mutationError)}
            error={mutationError}
            onDismiss={onDismissMutationError}
          />
        </div>
      )}
    </article>
  );
}

function QueueEmptyState({
  hasActiveFilters,
  onClearFilters,
}: {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}) {
  return (
    <Card className="gap-0 shadow-xs">
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
          <UsersRound className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-slate-900">
          {hasActiveFilters
            ? "No appointments match these filters"
            : "No patients in your queue yet"}
        </h2>
        <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
          {hasActiveFilters
            ? "Try a different appointment date or status, or clear the filters to view your full queue."
            : "Patients with appointments assigned to your doctor account will appear here with their visit and attendance details."}
        </p>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={onClearFilters}
          >
            <X className="size-3.5" aria-hidden="true" />
            Clear filters
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function QueueSummary({ queue }: { queue: QueueAppointment[] }) {
  const pendingCount = queue.filter(
    (appointment) => appointment.status === "Pending",
  ).length;
  const inProgressCount = queue.filter(
    (appointment) => appointment.status === "In-Progress",
  ).length;
  const completedCount = queue.filter(
    (appointment) => appointment.status === "Completed",
  ).length;

  return (
    <section
      aria-label="Queue summary"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <MetricCard
        label="Appointments shown"
        value={queue.length}
        detail="Matching the current queue filters"
        icon={CalendarDays}
      />
      <MetricCard
        label="Pending"
        value={pendingCount}
        detail="Awaiting consultation start"
        icon={Clock}
      />
      <MetricCard
        label="In-Progress"
        value={inProgressCount}
        detail="Currently in consultation"
        icon={UserCheck}
      />
      <MetricCard
        label="Completed"
        value={completedCount}
        detail="Finished consultations"
        icon={CheckCircle2}
      />
    </section>
  );
}

function QueueLoadingSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading patient queue...</span>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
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

      <Card className="gap-0 shadow-xs">
        <CardHeader className="border-b">
          <div className="h-5 w-44 rounded bg-slate-200" />
          <div className="mt-1 h-3 w-64 max-w-full rounded bg-slate-100" />
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {[0, 1].map((row) => (
            <div
              key={row}
              className="animate-pulse rounded-xl border border-slate-100 p-4"
            >
              <div className="flex items-start gap-3">
                <div className="size-11 shrink-0 rounded-xl bg-slate-100" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-44 rounded bg-slate-200" />
                  <div className="h-3 w-56 max-w-full rounded bg-slate-100" />
                </div>
              </div>
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((cell) => (
                  <div key={cell} className="space-y-1.5">
                    <div className="h-3 w-12 rounded bg-slate-100" />
                    <div className="h-4 w-24 rounded bg-slate-200" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export function OperatorPatients() {
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");

  const [queue, setQueue] = useState<QueueAppointment[]>([]);
  const [isLoadingQueue, setIsLoadingQueue] = useState(true);
  const [hasLoadedQueue, setHasLoadedQueue] = useState(false);
  const [queueError, setQueueError] = useState<ErrorState | null>(null);

  const [pendingMutation, setPendingMutation] =
    useState<PendingMutation | null>(null);
  const [mutationError, setMutationError] =
    useState<MutationErrorState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const queueRequestIdRef = useRef(0);

  const loadQueue = useCallback(async (filters: QueueFilters) => {
    const requestId = ++queueRequestIdRef.current;

    try {
      const data = await fetchDoctorQueue(filters);

      if (requestId !== queueRequestIdRef.current) {
        return;
      }

      setQueue(data);
      setQueueError(null);
      setHasLoadedQueue(true);
    } catch (error) {
      if (requestId !== queueRequestIdRef.current) {
        return;
      }

      setQueue([]);
      setQueueError(toErrorState(error));
      setHasLoadedQueue(true);
    } finally {
      if (requestId === queueRequestIdRef.current) {
        setIsLoadingQueue(false);
      }
    }
  }, []);

  useEffect(() => {
    const requestId = ++queueRequestIdRef.current;

    fetchDoctorQueue(INITIAL_FILTERS)
      .then((data) => {
        if (requestId !== queueRequestIdRef.current) {
          return;
        }

        setQueue(data);
        setQueueError(null);
        setHasLoadedQueue(true);
      })
      .catch((error: unknown) => {
        if (requestId !== queueRequestIdRef.current) {
          return;
        }

        setQueue([]);
        setQueueError(toErrorState(error));
        setHasLoadedQueue(true);
      })
      .finally(() => {
        if (requestId === queueRequestIdRef.current) {
          setIsLoadingQueue(false);
        }
      });

    return () => {
      queueRequestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!successMessage) {
      return;
    }

    const timer = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  function clearFeedback() {
    setSuccessMessage(null);
    setMutationError(null);
  }

  function applyFilters(nextDate: string, nextStatus: StatusFilter) {
    if (nextDate === dateFilter && nextStatus === statusFilter) {
      return;
    }

    setDateFilter(nextDate);
    setStatusFilter(nextStatus);
    clearFeedback();
    setQueue([]);
    setQueueError(null);
    setIsLoadingQueue(true);
    void loadQueue({ date: nextDate, status: nextStatus });
  }

  function handleClearFilters() {
    if (pendingMutation) {
      return;
    }

    applyFilters("", "");
  }

  function handleRefresh() {
    if (isLoadingQueue || pendingMutation) {
      return;
    }

    clearFeedback();
    setQueueError(null);
    setIsLoadingQueue(true);
    void loadQueue({ date: dateFilter, status: statusFilter });
  }

  async function handleStatusUpdate(
    appointment: QueueAppointment,
    nextStatus: NextStatus,
  ) {
    if (isLoadingQueue || pendingMutation) {
      return;
    }

    const filters: QueueFilters = {
      date: dateFilter,
      status: statusFilter,
    };

    setPendingMutation({
      appointmentId: appointment._id,
      type: "status",
    });
    clearFeedback();

    try {
      const updated = await updateQueueAppointmentStatus(
        appointment._id,
        nextStatus,
      );

      setQueue((current) =>
        current.map((item) =>
          item._id === updated._id ? updated : item,
        ),
      );
      setSuccessMessage(`Appointment status updated to ${updated.status}.`);

      await loadQueue(filters);
    } catch (error) {
      const errorState = toErrorState(error);
      setMutationError({ appointmentId: appointment._id, error: errorState });

      if (
        error instanceof ApiRequestError &&
        (error.status === 409 || error.status === 404)
      ) {
        await loadQueue(filters);
      }
    } finally {
      setPendingMutation(null);
    }
  }

  async function handleAttendanceUpdate(
    appointment: QueueAppointment,
    attendance: AttendanceMark,
  ) {
    if (
      isLoadingQueue ||
      pendingMutation ||
      appointment.attendance === attendance
    ) {
      return;
    }

    const filters: QueueFilters = {
      date: dateFilter,
      status: statusFilter,
    };

    setPendingMutation({
      appointmentId: appointment._id,
      type: "attendance",
      attendance,
    });
    clearFeedback();

    try {
      const updated = await updateQueueAppointmentAttendance(
        appointment._id,
        attendance,
      );

      setQueue((current) =>
        current.map((item) =>
          item._id === updated._id ? updated : item,
        ),
      );
      setSuccessMessage(`Attendance marked as ${updated.attendance}.`);

      await loadQueue(filters);
    } catch (error) {
      const errorState = toErrorState(error);
      setMutationError({ appointmentId: appointment._id, error: errorState });

      if (
        error instanceof ApiRequestError &&
        (error.status === 409 || error.status === 404)
      ) {
        await loadQueue(filters);
      }
    } finally {
      setPendingMutation(null);
    }
  }

  const activeFilters: QueueFilters = {
    date: dateFilter,
    status: statusFilter,
  };
  const hasActiveFilters = Boolean(dateFilter || statusFilter);
  const actionsDisabled = isLoadingQueue || pendingMutation !== null;
  const orphanMutationError =
    mutationError &&
    !queue.some(
      (appointment) => appointment._id === mutationError.appointmentId,
    )
      ? mutationError.error
      : null;

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Care team"
        title="My Patients"
        description="Review patients scheduled with you, mark attendance, and progress consultations from Pending to In-Progress to Completed."
        actions={
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleRefresh}
            disabled={isLoadingQueue || pendingMutation !== null}
          >
            <RefreshCw
              className={cn("size-4", isLoadingQueue && "animate-spin")}
              aria-hidden="true"
            />
            {isLoadingQueue
              ? hasLoadedQueue
                ? "Refreshing..."
                : "Loading..."
              : "Refresh"}
          </Button>
        }
      />

      {successMessage && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">{successMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="rounded-md p-1 transition-colors hover:bg-emerald-100"
            aria-label="Dismiss message"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <Card className="mb-6 gap-0 shadow-xs">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="size-4 text-teal-600" aria-hidden="true" />
            Queue filters
          </CardTitle>
          <CardDescription>
            Filter your patient queue by appointment date and status.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="queue-date-filter"
                  className="text-xs font-medium text-slate-600"
                >
                  Appointment date
                </Label>
                <Input
                  id="queue-date-filter"
                  type="date"
                  value={dateFilter}
                  onChange={(event) =>
                    applyFilters(event.target.value, statusFilter)
                  }
                  disabled={pendingMutation !== null}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="queue-status-filter"
                  className="text-xs font-medium text-slate-600"
                >
                  Appointment status
                </Label>
                <select
                  id="queue-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    applyFilters(
                      dateFilter,
                      event.target.value as StatusFilter,
                    )
                  }
                  disabled={pendingMutation !== null}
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
                disabled={pendingMutation !== null}
              >
                <X className="size-4" aria-hidden="true" />
                Clear filters
              </Button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
            <span className="font-medium text-slate-600">
              Valid status progression:
            </span>
            <StatusBadge status="Pending" />
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <StatusBadge status="In-Progress" />
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <StatusBadge status="Completed" />
          </div>
        </CardContent>
      </Card>

      {hasLoadedQueue && queueError ? (
        <ErrorPanel
          title={getQueueErrorTitle(queueError)}
          error={queueError}
          onRetry={handleRefresh}
        />
      ) : !hasLoadedQueue || (isLoadingQueue && queue.length === 0) ? (
        <QueueLoadingSkeleton />
      ) : (
        <>
          {orphanMutationError && (
            <div className="mb-6">
              <ErrorPanel
                title={getMutationErrorTitle(orphanMutationError)}
                error={orphanMutationError}
                onDismiss={() => setMutationError(null)}
              />
            </div>
          )}

          <QueueSummary queue={queue} />

          <div className="mt-6">
            {queue.length === 0 ? (
              <QueueEmptyState
                hasActiveFilters={hasActiveFilters}
                onClearFilters={handleClearFilters}
              />
            ) : (
              <Card className="gap-0 shadow-xs">
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <UsersRound
                      className="size-4 text-teal-600"
                      aria-hidden="true"
                    />
                    Patient queue
                  </CardTitle>
                  <CardDescription>
                    {getQueueDescription(queue.length, activeFilters)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {queue.map((appointment) => (
                    <QueueAppointmentCard
                      key={appointment._id}
                      appointment={appointment}
                      pendingMutation={
                        pendingMutation?.appointmentId === appointment._id
                          ? pendingMutation
                          : null
                      }
                      actionsDisabled={actionsDisabled}
                      mutationError={
                        mutationError?.appointmentId === appointment._id
                          ? mutationError.error
                          : null
                      }
                      onUpdateStatus={(nextStatus) =>
                        void handleStatusUpdate(appointment, nextStatus)
                      }
                      onUpdateAttendance={(attendance) =>
                        void handleAttendanceUpdate(appointment, attendance)
                      }
                      onDismissMutationError={() => setMutationError(null)}
                    />
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xs">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-teal-600"
          aria-hidden="true"
        />
        <p className="leading-6">
          Queue data, attendance marks, and progress updates are scoped to the
          doctor account verified from your session by the backend. Doctor and
          patient identifiers are never supplied by the browser.
        </p>
      </div>
    </DashboardPage>
  );
}
