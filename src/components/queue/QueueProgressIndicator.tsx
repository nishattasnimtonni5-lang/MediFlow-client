"use client";

import type { QueueStatus } from "@/lib/queue";
import { cn } from "@/lib/utils";

const STATUS_BAR_STYLES: Record<QueueStatus, string> = {
  Waiting: "from-sky-500 to-teal-400",
  "Almost Your Turn": "from-amber-500 to-orange-400",
  "In Consultation": "from-teal-500 to-emerald-400",
  Completed: "from-emerald-500 to-teal-500",
  Cancelled: "from-rose-500 to-rose-400",
};

export function QueueProgressIndicator({
  progressPercent,
  status,
  tokenNumber,
  currentServingToken,
  patientsAhead,
  size = "md",
  className,
}: {
  progressPercent: number;
  status: QueueStatus;
  tokenNumber?: number;
  currentServingToken?: number | null;
  patientsAhead?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const barHeight =
    size === "sm" ? "h-1.5" : size === "lg" ? "h-3" : "h-2";

  return (
    <div className={cn("w-full", className)}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-label={`Queue progress ${clamped}%`}
        className={cn(
          "w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/70",
          barHeight,
        )}
      >
        <div
          className={cn(
            "h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out",
            STATUS_BAR_STYLES[status],
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {typeof tokenNumber === "number" && (
            <span>
              Your token{" "}
              <span className="font-semibold text-slate-800">
                #{tokenNumber}
              </span>
            </span>
          )}
          <span>
            Now serving{" "}
            <span className="font-semibold text-slate-800">
              {currentServingToken ? `#${currentServingToken}` : "—"}
            </span>
          </span>
          {typeof patientsAhead === "number" && (
            <span>
              <span className="font-semibold text-slate-800">
                {patientsAhead}
              </span>{" "}
              {patientsAhead === 1 ? "patient" : "patients"} ahead
            </span>
          )}
        </div>
        <span className="font-semibold text-slate-700">{clamped}%</span>
      </div>
    </div>
  );
}
