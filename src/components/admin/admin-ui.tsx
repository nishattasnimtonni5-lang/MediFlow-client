"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CircleAlert,
  Loader2,
  MapPin,
  RefreshCw,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import type {
  AppointmentAttendance,
  AppointmentMode,
  ErrorState,
} from "@/lib/admin-api";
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

export function formatAppointmentDate(value: string): string {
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

export function formatTime(value: string): string {
  if (!TIME_PATTERN.test(value)) {
    return value;
  }

  const [hour, minute] = value.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;

  return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatDuration(startTime: string, endTime: string): string {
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

export function formatFee(value: number): string {
  if (!Number.isFinite(value)) {
    return "Unavailable";
  }

  return `৳${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value)}`;
}

export function formatDateTime(value: string): string {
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

export function getInitials(
  name: string | undefined | null,
  fallback = "DR",
): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return parts[0]?.slice(0, 2).toUpperCase() ?? fallback;
}

export function ErrorPanel({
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

export function SuccessBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div
      role="status"
      className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
    >
      <span className="flex items-center gap-2">
        <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
        <span className="font-medium">{message}</span>
      </span>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-md p-1 transition-colors hover:bg-emerald-100"
        aria-label="Dismiss message"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ConfirmPanel({
  id,
  title,
  description,
  confirmLabel,
  pendingLabel,
  isPending,
  tone = "default",
  onConfirm,
  onCancel,
}: {
  id: string;
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  isPending: boolean;
  tone?: "default" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const isDanger = tone === "danger";

  return (
    <div
      id={id}
      className={cn(
        "mt-4 rounded-lg border p-4 text-sm",
        isDanger
          ? "border-red-200 bg-red-50 text-red-950"
          : "border-amber-200 bg-amber-50 text-amber-950",
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className={cn(
            "mt-0.5 size-4 shrink-0",
            isDanger ? "text-red-700" : "text-amber-700",
          )}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          <p
            className={cn(
              "mt-1 leading-6",
              isDanger ? "text-red-900/80" : "text-amber-900/80",
            )}
          >
            {description}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={isDanger ? "destructive" : "default"}
              size="sm"
              onClick={onConfirm}
              disabled={isPending}
            >
              {isPending && (
                <Loader2
                  className="size-3.5 animate-spin"
                  aria-hidden="true"
                />
              )}
              {isPending ? pendingLabel : confirmLabel}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancel}
              disabled={isPending}
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InfoTile({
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

export function VerificationBadge({ isVerified }: { isVerified: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        isVerified
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : "bg-amber-50 text-amber-700 ring-amber-200",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {isVerified ? "Verified" : "Pending verification"}
    </span>
  );
}

export function SuspensionBadge({ isSuspended }: { isSuspended: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        isSuspended
          ? "bg-red-50 text-red-700 ring-red-200"
          : "bg-emerald-50 text-emerald-700 ring-emerald-200",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {isSuspended ? "Suspended" : "Active"}
    </span>
  );
}

export function EmailVerificationBadge({
  isVerified,
}: {
  isVerified: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        isVerified
          ? "bg-teal-50 text-teal-700 ring-teal-200"
          : "bg-amber-50 text-amber-700 ring-amber-200",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {isVerified ? "Email verified" : "Email unverified"}
    </span>
  );
}

export function ModeBadge({ mode }: { mode: AppointmentMode }) {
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

export function AttendanceBadge({
  attendance,
}: {
  attendance: AppointmentAttendance;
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

export function AdminListSkeleton({
  label,
  rows = 2,
}: {
  label: string;
  rows?: number;
}) {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">{label}</span>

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
          {Array.from({ length: rows }, (_, row) => (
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

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="gap-0 shadow-xs">
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-slate-900">
          {title}
        </h2>
        <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
          {description}
        </p>
        {actionLabel && onAction && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={onAction}
          >
            <X className="size-3.5" aria-hidden="true" />
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function DetailLoading({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 text-sm text-slate-500"
    >
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

export function DetailSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </h4>
      <div className="mt-3">{children}</div>
    </section>
  );
}
