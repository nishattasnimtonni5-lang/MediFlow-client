import Link from "next/link";
import type { ReactNode } from "react";
import {
  ChevronRight,
  CircleAlert,
  Database,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

export function DashboardPage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
            {value}
          </p>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
    </div>
  );
}

export function BackendStatusBanner({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950"
    >
      <Database
        className="mt-0.5 size-5 shrink-0 text-amber-700"
        aria-hidden="true"
      />
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 text-sm leading-6 text-amber-900/80">
          {description}
        </p>
      </div>
    </div>
  );
}

export function ApiPendingState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
      <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200">
        <CircleAlert className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-700">
        Waiting for backend API support
      </p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
        {message}
      </p>
    </div>
  );
}

export function FeatureUnavailablePanel({
  title,
  description,
  requirements,
  note,
}: {
  title: string;
  description: string;
  requirements: readonly string[];
  note?: string;
}) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
      <div className="flex items-start gap-3">
        <Database
          className="mt-0.5 size-5 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-amber-900/80">
            {description}
          </p>
        </div>
      </div>

      {requirements.length > 0 && (
        <div className="mt-4 border-t border-amber-200/80 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Required backend capabilities
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {requirements.map((requirement) => (
              <li
                key={requirement}
                className="flex items-start gap-2 rounded-lg border border-amber-200/70 bg-white/60 px-3 py-2.5 text-sm text-amber-950/90"
              >
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{requirement}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {note && (
        <p className="mt-3 text-xs leading-5 text-amber-900/75">{note}</p>
      )}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Confirmed: "bg-teal-50 text-teal-700 ring-teal-200",
  "In-Progress": "bg-sky-50 text-sky-700 ring-sky-200",
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Cancelled: "bg-red-50 text-red-700 ring-red-200",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        STATUS_STYLES[status] ?? "bg-slate-50 text-slate-700 ring-slate-200",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function StatusLegend({
  title = "Appointment statuses",
  statuses,
}: {
  title?: string;
  statuses: readonly string[];
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {statuses.map((status) => (
          <StatusBadge key={status} status={status} />
        ))}
      </div>
    </div>
  );
}

export function QuickLink({
  href,
  title,
  description,
  icon: Icon,
  status,
}: {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  status?: "available" | "pending";
}) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-sm"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-900 group-hover:text-teal-800">
            {title}
          </span>
          {status && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-medium ring-1",
                status === "available"
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-amber-50 text-amber-700 ring-amber-200",
              )}
            >
              {status === "available" ? "Available" : "Awaiting API"}
            </span>
          )}
        </span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">
          {description}
        </span>
        <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-teal-700">
          Open
          <ChevronRight
            className="size-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </span>
    </Link>
  );
}
