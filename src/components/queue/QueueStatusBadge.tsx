"use client";

import { BellRing, CheckCircle2, Clock, Stethoscope, XCircle } from "lucide-react";
import type { QueueStatus } from "@/lib/queue";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<
  QueueStatus,
  { className: string; icon: typeof Clock }
> = {
  Waiting: {
    className: "border-sky-200 bg-sky-50 text-sky-700",
    icon: Clock,
  },
  "Almost Your Turn": {
    className: "border-amber-200 bg-amber-50 text-amber-800",
    icon: BellRing,
  },
  "In Consultation": {
    className: "border-teal-200 bg-teal-50 text-teal-700",
    icon: Stethoscope,
  },
  Completed: {
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  },
  Cancelled: {
    className: "border-rose-200 bg-rose-50 text-rose-700",
    icon: XCircle,
  },
};

export function QueueStatusBadge({
  status,
  size = "md",
  className,
}: {
  status: QueueStatus;
  size?: "sm" | "md";
  className?: string;
}) {
  const { className: toneClassName, icon: Icon } = STATUS_STYLES[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold",
        size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        toneClassName,
        className,
      )}
    >
      <Icon className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
      {status}
    </span>
  );
}
