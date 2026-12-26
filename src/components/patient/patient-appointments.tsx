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
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  RefreshCw,
  Stethoscope,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
  StatusBadge,
  StatusLegend,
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

type AppointmentMode = "In-Person" | "Online";

interface AppointmentDoctor {
  _id: string;
  doctorId: string;
  name: string;
  specialization: string;
  qualification: string;
  hospital: string;
  profileImage?: string;
}

interface Appointment {
  _id: string;
  patient: string;
  doctor: AppointmentDoctor | null;
  doctorId: string;
  slot?: string | null;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: AppointmentMode;
  status: AppointmentStatus;
  meetLink?: string | null;
  cancelledAt?: string;
  createdAt?: string;
  updatedAt?: string;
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

interface CancelErrorState {
  appointmentId: string;
  error: ErrorState;
}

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

  return `৳${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value)}`;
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

  return parts[0]?.slice(0, 2).toUpperCase() ?? "DR";
}

function toErrorState(error: unknown): ErrorState {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) {
      return {
        status: 401,
        message:
          "Your session has expired. Please sign in again to manage your appointments.",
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

function getGeneralErrorTitle(error: ErrorState, fallback: string): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Access denied";
  }

  if (error.status === 400) {
    return "Invalid request";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return fallback;
}

function getDetailErrorTitle(error: ErrorState): string {
  if (error.status === 404) {
    return "Appointment not found";
  }

  return getGeneralErrorTitle(error, "Unable to load appointment details");
}

function getCancelErrorTitle(error: ErrorState): string {
  if (error.status === 404) {
    return "Appointment not found";
  }

  if (error.status === 409) {
    return "Cancellation unavailable";
  }

  return getGeneralErrorTitle(error, "Unable to cancel appointment");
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

/** Same-origin fallback used when the care server cannot be reached. */
async function requestInternalApi<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiRequestError(
      "Unable to load your appointments right now. Please try again.",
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

async function fetchAppointments(): Promise<Appointment[]> {
  try {
    const data = await requestApi<Appointment[]>("/api/v1/appointments");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    const status =
      error instanceof ApiRequestError ? error.status : 0;
    if (
      status !== 0 &&
      status !== 401 &&
      status !== 403 &&
      status !== 404 &&
      status !== 500 &&
      status !== 502 &&
      status !== 503 &&
      status !== 504
    ) {
      throw error;
    }

    // The care server appointments API is unreachable; list appointments booked
    // through MediFlow directly from the authenticated patient fallback route.
    const data = await requestInternalApi<Appointment[]>("/api/appointments");
    return Array.isArray(data) ? data : [];
  }
}

async function fetchAppointmentById(id: string): Promise<Appointment> {
  const data = await requestApi<Appointment>(
    `/api/v1/appointments/${encodeURIComponent(id)}`,
  );

  if (!data || typeof data !== "object" || typeof data._id !== "string") {
    throw new ApiRequestError(
      "The server returned an invalid appointment response.",
      500,
    );
  }

  return data;
}

async function cancelAppointmentById(id: string): Promise<Appointment> {
  const data = await requestApi<Appointment>(
    `/api/v1/appointments/${encodeURIComponent(id)}/cancel`,
    {
      method: "PATCH",
    },
  );

  if (!data || typeof data !== "object" || typeof data._id !== "string") {
    throw new ApiRequestError(
      "The server returned an invalid appointment response.",
      500,
    );
  }

  return data;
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

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-slate-900">
        {value}
      </dd>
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

function AppointmentDetails({ appointment }: { appointment: Appointment }) {
  const doctor = appointment.doctor;
  const duration = formatDuration(appointment.startTime, appointment.endTime);
  const timeRange = `${formatTime(appointment.startTime)} – ${formatTime(
    appointment.endTime,
  )}`;
  const doctorId =
    doctor?.doctorId?.trim() || appointment.doctorId?.trim() || "Unavailable";

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Appointment details
        </p>
        <p className="break-all text-xs text-slate-500">
          Reference:{" "}
          <span className="font-mono text-slate-700">{appointment._id}</span>
        </p>
      </div>

      <dl className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        <DetailItem label="Date" value={formatDate(appointment.date)} />
        <DetailItem
          label="Time"
          value={duration ? `${timeRange} (${duration})` : timeRange}
        />
        <DetailItem
          label="Consultation mode"
          value={<ModeBadge mode={appointment.mode} />}
        />
        <DetailItem
          label="Consultation fee"
          value={formatFee(appointment.consultationFee)}
        />
        <DetailItem
          label="Qualification"
          value={doctor?.qualification?.trim() || "Unavailable"}
        />
        <DetailItem
          label="Hospital / clinic"
          value={doctor?.hospital?.trim() || "Unavailable"}
        />
        <DetailItem label="Doctor ID" value={doctorId} />
        <DetailItem
          label="Booked on"
          value={
            appointment.createdAt
              ? formatDateTime(appointment.createdAt)
              : "Unavailable"
          }
        />
        {appointment.cancelledAt && (
          <DetailItem
            label="Cancelled at"
            value={formatDateTime(appointment.cancelledAt)}
          />
        )}
      </dl>
    </div>
  );
}

interface AppointmentCardProps {
  appointment: Appointment;
  isExpanded: boolean;
  isLoadingDetail: boolean;
  detailAppointment: Appointment | null;
  detailError: ErrorState | null;
  isConfirming: boolean;
  isCancelling: boolean;
  cancelDisabled: boolean;
  cancelError: ErrorState | null;
  onToggleDetails: () => void;
  onRetryDetails: () => void;
  onRequestCancel: () => void;
  onDismissConfirm: () => void;
  onConfirmCancel: () => void;
  onDismissCancelError: () => void;
}

function AppointmentCard({
  appointment,
  isExpanded,
  isLoadingDetail,
  detailAppointment,
  detailError,
  isConfirming,
  isCancelling,
  cancelDisabled,
  cancelError,
  onToggleDetails,
  onRetryDetails,
  onRequestCancel,
  onDismissConfirm,
  onConfirmCancel,
  onDismissCancelError,
}: AppointmentCardProps) {
  const doctor = appointment.doctor;
  const doctorName = doctor?.name?.trim() || "Doctor details unavailable";
  const specialization = doctor?.specialization?.trim();
  const hospital = doctor?.hospital?.trim();
  const isPending = appointment.status === "Pending";
  const duration = formatDuration(appointment.startTime, appointment.endTime);
  const timeRange = `${formatTime(appointment.startTime)} – ${formatTime(
    appointment.endTime,
  )}`;
  const detailsId = `appointment-details-${appointment._id}`;
  const cancelConfirmId = `cancel-confirm-${appointment._id}`;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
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
            </div>
            <p className="mt-0.5 text-sm text-slate-600">
              {specialization || "Specialist consultation"}
            </p>
            {hospital && (
              <p className="mt-0.5 text-xs text-slate-500">{hospital}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleDetails}
            aria-expanded={isExpanded}
            aria-controls={isExpanded ? detailsId : undefined}
          >
            {isExpanded ? (
              <ChevronUp className="size-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3.5" aria-hidden="true" />
            )}
            {isExpanded ? "Hide details" : "View details"}
          </Button>
          {isPending && !isConfirming && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
              onClick={onRequestCancel}
              aria-controls={cancelConfirmId}
              disabled={cancelDisabled}
            >
              <CalendarX2 className="size-3.5" aria-hidden="true" />
              Cancel
            </Button>
          )}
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

      {/* Join Meeting button — only for Online appointments with a confirmed Meet link */}
      {appointment.mode === "Online" &&
        appointment.meetLink &&
        (appointment.status === "Confirmed" || appointment.status === "In-Progress") && (
          <div className="mt-4">
            <a
              href={appointment.meetLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
            >
              <Video className="size-4" aria-hidden="true" />
              Join Google Meet
            </a>
          </div>
        )}

      {appointment.mode === "Online" &&
        !appointment.meetLink &&
        (appointment.status === "Confirmed" || appointment.status === "In-Progress") && (
          <p className="mt-3 text-xs text-slate-500">
            Meet link will appear here once your doctor connects Google Calendar.
          </p>
        )}

      {isPending && isConfirming && (
        <div
          id={cancelConfirmId}
          className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                Cancel this pending appointment?
              </p>
              <p className="mt-1 leading-6 text-amber-900/80">
                This appointment will be marked as Cancelled and this action
                cannot be undone.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={onConfirmCancel}
                  disabled={isCancelling}
                >
                  {isCancelling ? (
                    <Loader2
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <X className="size-3.5" aria-hidden="true" />
                  )}
                  {isCancelling ? "Cancelling..." : "Confirm cancellation"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onDismissConfirm}
                  disabled={isCancelling}
                >
                  Keep appointment
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {cancelError && (
        <div className="mt-4">
          <ErrorPanel
            compact
            title={getCancelErrorTitle(cancelError)}
            error={cancelError}
            onDismiss={onDismissCancelError}
          />
        </div>
      )}

      {isExpanded && (
        <div
          id={detailsId}
          className="mt-4 border-t border-slate-100 pt-4"
        >
          {isLoadingDetail ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600"
            >
              <Loader2
                className="size-4 animate-spin text-teal-600"
                aria-hidden="true"
              />
              Loading appointment details...
            </div>
          ) : detailError ? (
            <ErrorPanel
              compact
              title={getDetailErrorTitle(detailError)}
              error={detailError}
              onRetry={onRetryDetails}
              retryLabel="Retry details"
            />
          ) : detailAppointment &&
            detailAppointment._id === appointment._id ? (
            <AppointmentDetails appointment={detailAppointment} />
          ) : (
            <p className="text-sm text-slate-500">
              Appointment details are unavailable.
            </p>
          )}
        </div>
      )}
    </article>
  );
}

function SectionEmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
      <Icon
        className="mx-auto size-5 text-slate-400"
        aria-hidden="true"
      />
      <p className="mt-2 text-sm font-medium text-slate-700">{title}</p>
      <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>
    </div>
  );
}

function AppointmentsEmptyState() {
  return (
    <Card className="gap-0 shadow-xs">
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
          <CalendarX2 className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-slate-900">
          No appointments yet
        </h2>
        <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
          Appointments linked to your patient account will appear here with
          their doctor, schedule, and status.
        </p>
      </CardContent>
    </Card>
  );
}

function AppointmentSummary({
  appointments,
}: {
  appointments: Appointment[];
}) {
  const upcomingCount = appointments.filter(
    (appointment) =>
      appointment.status !== "Completed" &&
      appointment.status !== "Cancelled",
  ).length;
  const pendingCount = appointments.filter(
    (appointment) => appointment.status === "Pending",
  ).length;
  const historyCount = appointments.length - upcomingCount;

  return (
    <section
      aria-label="Appointment summary"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <MetricCard
        label="Total appointments"
        value={appointments.length}
        detail="All appointments on your account"
        icon={CalendarDays}
      />
      <MetricCard
        label="Upcoming & active"
        value={upcomingCount}
        detail="Pending, confirmed, or in progress"
        icon={CalendarClock}
      />
      <MetricCard
        label="Pending"
        value={pendingCount}
        detail="Eligible for cancellation"
        icon={Clock}
      />
      <MetricCard
        label="History"
        value={historyCount}
        detail="Completed or cancelled"
        icon={CalendarCheck}
      />
    </section>
  );
}

function AppointmentsLoadingSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading appointments...</span>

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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {[0, 1].map((section) => (
            <Card key={section} className="gap-0 shadow-xs">
              <CardHeader className="border-b">
                <div className="h-5 w-44 rounded bg-slate-200" />
                <div className="h-3 w-64 max-w-full rounded bg-slate-100" />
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
                        <div className="h-4 w-40 rounded bg-slate-200" />
                        <div className="h-3 w-28 rounded bg-slate-100" />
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
          ))}
        </div>

        <div className="space-y-6">
          {[0, 1].map((card) => (
            <Card key={card} className="gap-0 shadow-xs">
              <CardHeader className="border-b">
                <div className="h-5 w-40 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                <div className="h-7 w-full rounded-full bg-slate-100" />
                <div className="h-7 w-4/5 rounded-full bg-slate-100" />
                <div className="h-7 w-3/5 rounded-full bg-slate-100" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PatientAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [hasLoadedList, setHasLoadedList] = useState(false);
  const [listError, setListError] = useState<ErrorState | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailAppointment, setDetailAppointment] =
    useState<Appointment | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<ErrorState | null>(null);

  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<CancelErrorState | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const listRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);

  const loadAppointments = useCallback(async () => {
    const requestId = ++listRequestIdRef.current;

    try {
      const data = await fetchAppointments();

      if (requestId !== listRequestIdRef.current) {
        return;
      }

      setListError(null);
      setAppointments(data);
      setHasLoadedList(true);
    } catch (error) {
      if (requestId !== listRequestIdRef.current) {
        return;
      }

      setAppointments([]);
      setHasLoadedList(true);
      setListError(toErrorState(error));
    } finally {
      if (requestId === listRequestIdRef.current) {
        setIsLoadingList(false);
      }
    }
  }, []);

  useEffect(() => {
    const requestId = ++listRequestIdRef.current;

    fetchAppointments()
      .then((data) => {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setListError(null);
        setAppointments(data);
        setHasLoadedList(true);
      })
      .catch((error: unknown) => {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setAppointments([]);
        setHasLoadedList(true);
        setListError(toErrorState(error));
      })
      .finally(() => {
        if (requestId === listRequestIdRef.current) {
          setIsLoadingList(false);
        }
      });

    return () => {
      listRequestIdRef.current += 1;
      detailRequestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!successMessage) {
      return;
    }

    const timer = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  function resetDetail() {
    detailRequestIdRef.current += 1;
    setExpandedId(null);
    setDetailAppointment(null);
    setDetailError(null);
    setIsLoadingDetail(false);
  }

  function loadAppointmentDetail(appointmentId: string) {
    const requestId = ++detailRequestIdRef.current;

    setExpandedId(appointmentId);
    setDetailAppointment(null);
    setDetailError(null);
    setIsLoadingDetail(true);

    fetchAppointmentById(appointmentId)
      .then((data) => {
        if (requestId !== detailRequestIdRef.current) {
          return;
        }

        setDetailAppointment(data);
      })
      .catch((error: unknown) => {
        if (requestId !== detailRequestIdRef.current) {
          return;
        }

        setDetailError(toErrorState(error));
      })
      .finally(() => {
        if (requestId === detailRequestIdRef.current) {
          setIsLoadingDetail(false);
        }
      });
  }

  function handleRefresh() {
    if (isLoadingList || cancellingId) {
      return;
    }

    resetDetail();
    setConfirmCancelId(null);
    setCancelError(null);
    setSuccessMessage(null);
    setIsLoadingList(true);
    setListError(null);
    void loadAppointments();
  }

  function handleToggleDetails(appointmentId: string) {
    if (expandedId === appointmentId) {
      resetDetail();
      return;
    }

    loadAppointmentDetail(appointmentId);
  }

  function handleRequestCancel(appointmentId: string) {
    setConfirmCancelId(appointmentId);
    setCancelError(null);
    setSuccessMessage(null);
  }

  async function handleConfirmCancel(appointmentId: string) {
    setCancellingId(appointmentId);
    setCancelError(null);
    setSuccessMessage(null);

    try {
      const updated = await cancelAppointmentById(appointmentId);

      setAppointments((current) =>
        current.map((appointment) =>
          appointment._id === updated._id ? updated : appointment,
        ),
      );
      setDetailAppointment((current) =>
        current && current._id === updated._id ? updated : current,
      );
      setConfirmCancelId(null);
      setSuccessMessage("Appointment cancelled successfully.");

      await loadAppointments();
    } catch (error) {
      const errorState = toErrorState(error);
      setCancelError({ appointmentId, error: errorState });

      if (
        error instanceof ApiRequestError &&
        (error.status === 409 || error.status === 404)
      ) {
        setConfirmCancelId(null);
        void loadAppointments();

        if (expandedId === appointmentId) {
          loadAppointmentDetail(appointmentId);
        }
      }
    } finally {
      setCancellingId(null);
    }
  }

  const upcomingAppointments = appointments.filter(
    (appointment) =>
      appointment.status !== "Completed" &&
      appointment.status !== "Cancelled",
  );
  const historyAppointments = appointments.filter(
    (appointment) =>
      appointment.status === "Completed" ||
      appointment.status === "Cancelled",
  );

  function renderAppointmentCard(appointment: Appointment) {
    const isExpanded = expandedId === appointment._id;

    return (
      <AppointmentCard
        key={appointment._id}
        appointment={appointment}
        isExpanded={isExpanded}
        isLoadingDetail={isExpanded && isLoadingDetail}
        detailAppointment={isExpanded ? detailAppointment : null}
        detailError={isExpanded ? detailError : null}
        isConfirming={
          confirmCancelId === appointment._id &&
          appointment.status === "Pending"
        }
        isCancelling={cancellingId === appointment._id}
        cancelDisabled={isLoadingList || cancellingId !== null}
        cancelError={
          cancelError?.appointmentId === appointment._id
            ? cancelError.error
            : null
        }
        onToggleDetails={() => handleToggleDetails(appointment._id)}
        onRetryDetails={() => loadAppointmentDetail(appointment._id)}
        onRequestCancel={() => handleRequestCancel(appointment._id)}
        onDismissConfirm={() => setConfirmCancelId(null)}
        onConfirmCancel={() => void handleConfirmCancel(appointment._id)}
        onDismissCancelError={() => setCancelError(null)}
      />
    );
  }

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Care"
        title="My Appointments"
        description="Review upcoming and completed consultations, inspect appointment details, and cancel eligible pending appointments."
        actions={
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleRefresh}
            disabled={isLoadingList || cancellingId !== null}
          >
            <RefreshCw
              className={cn("size-4", isLoadingList && "animate-spin")}
              aria-hidden="true"
            />
            {isLoadingList
              ? hasLoadedList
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

      {hasLoadedList && listError ? (
        <ErrorPanel
          title={getGeneralErrorTitle(listError, "Unable to load appointments")}
          error={listError}
          onRetry={handleRefresh}
        />
      ) : !hasLoadedList || (isLoadingList && appointments.length === 0) ? (
        <AppointmentsLoadingSkeleton />
      ) : (
        <>
          <AppointmentSummary appointments={appointments} />

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-6">
              {appointments.length === 0 ? (
                <AppointmentsEmptyState />
              ) : (
                <>
                  <Card className="gap-0 shadow-xs">
                    <CardHeader className="border-b">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <CalendarClock
                          className="size-4 text-teal-600"
                          aria-hidden="true"
                        />
                        Upcoming &amp; active
                      </CardTitle>
                      <CardDescription>
                        Pending, confirmed, and in-progress consultations.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4">
                      {upcomingAppointments.length > 0 ? (
                        upcomingAppointments.map(renderAppointmentCard)
                      ) : (
                        <SectionEmptyState
                          icon={CalendarClock}
                          title="No upcoming appointments"
                          description="New bookings and active consultations will appear here."
                        />
                      )}
                    </CardContent>
                  </Card>

                  <Card className="gap-0 shadow-xs">
                    <CardHeader className="border-b">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <CalendarCheck
                          className="size-4 text-teal-600"
                          aria-hidden="true"
                        />
                        Completed &amp; cancelled
                      </CardTitle>
                      <CardDescription>
                        Past consultations and cancelled appointments.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-4">
                      {historyAppointments.length > 0 ? (
                        historyAppointments.map(renderAppointmentCard)
                      ) : (
                        <SectionEmptyState
                          icon={CalendarCheck}
                          title="No appointment history yet"
                          description="Completed and cancelled appointments will appear here."
                        />
                      )}
                    </CardContent>
                  </Card>
                </>
              )}
            </div>

            <aside className="space-y-6">
              <Card className="gap-0 shadow-xs">
                <CardHeader className="border-b">
                  <CardTitle className="text-base">
                    Appointment statuses
                  </CardTitle>
                  <CardDescription>
                    Statuses returned for your appointments.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <StatusLegend
                    title="Status guide"
                    statuses={APPOINTMENT_STATUSES}
                  />
                  <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-500">
                    Only appointments with the Pending status can be cancelled.
                  </p>
                </CardContent>
              </Card>

              <Card className="gap-0 shadow-xs">
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarX2
                      className="size-4 text-teal-600"
                      aria-hidden="true"
                    />
                    Cancellation policy
                  </CardTitle>
                  <CardDescription>
                    What happens when you cancel a pending appointment.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-4 text-sm leading-6 text-slate-600">
                  <p>
                    You will be asked to confirm before a Pending appointment is
                    cancelled.
                  </p>
                  <p>
                    Cancelled appointments stay visible in your appointment
                    history.
                  </p>
                  <p>
                    The list refreshes after cancellation so the latest status
                    is always shown.
                  </p>
                </CardContent>
              </Card>
            </aside>
          </div>
        </>
      )}
    </DashboardPage>
  );
}
