"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";
import type { DoctorAvailabilityStatus } from "@/lib/doctors";
import { cn } from "@/lib/utils";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const STATUS_STYLES: Record<
  DoctorAvailabilityStatus,
  { active: string; label: string }
> = {
  Available: {
    active:
      "bg-emerald-600 text-white ring-emerald-700 hover:bg-emerald-700",
    label: "Available",
  },
  Busy: {
    active: "bg-orange-500 text-white ring-orange-600 hover:bg-orange-600",
    label: "Busy",
  },
  Offline: {
    active: "bg-slate-500 text-white ring-slate-600 hover:bg-slate-600",
    label: "Offline",
  },
};

const STATUSES: DoctorAvailabilityStatus[] = ["Available", "Busy", "Offline"];

/**
 * Doctor-facing availability toggle.
 * Calls PATCH /api/v1/doctor/availability with credentials:'include' so the
 * Better Auth session cookie is sent and requireDoctor authenticates the
 * request server-side — the doctor never sends their own ID.
 * Patients cannot reach this component (dashboard is role-guarded).
 */
export function AvailabilityToggle({
  initialStatus,
}: {
  initialStatus: DoctorAvailabilityStatus;
}) {
  const [current, setCurrent] = useState<DoctorAvailabilityStatus>(initialStatus);
  const [pending, setPending] = useState<DoctorAvailabilityStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSelect = async (status: DoctorAvailabilityStatus) => {
    if (status === current || pending !== null) return;
    setError(null);
    setSuccess(false);
    setPending(status);

    try {
      const res = await fetch(`${API_BASE}/api/v1/doctor/availability`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ availabilityStatus: status }),
      });

      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: { availabilityStatus?: DoctorAvailabilityStatus };
      } | null;

      if (res.ok && data?.success && data.data?.availabilityStatus) {
        setCurrent(data.data.availabilityStatus);
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError(data?.message ?? "Failed to update status. Please try again.");
      }
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <p className="text-sm font-semibold text-slate-900">
        Your availability status
      </p>
      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
        Let patients know whether you are currently taking consultations. This
        is separate from your slot schedule.
      </p>

      <div
        role="radiogroup"
        aria-label="Availability status"
        className="mt-4 flex flex-wrap gap-2"
      >
        {STATUSES.map((status) => {
          const styles = STATUS_STYLES[status];
          const isActive = current === status;
          const isLoading = pending === status;

          return (
            <button
              key={status}
              type="button"
              role="radio"
              aria-checked={isActive}
              disabled={pending !== null}
              onClick={() => void handleSelect(status)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-xl px-4 text-sm font-semibold ring-1 transition-all",
                isActive
                  ? styles.active
                  : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-50",
              )}
            >
              {isLoading && (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              )}
              {status}
            </button>
          );
        })}
      </div>

      {success && (
        <p
          role="status"
          className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-700"
        >
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          Status updated to <strong>{current}</strong>
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 flex items-center gap-1.5 text-xs font-medium text-red-600"
        >
          <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
