import type { DoctorAvailabilityStatus } from "@/lib/doctors";
import { cn } from "@/lib/utils";

const CONFIG: Record<
  DoctorAvailabilityStatus,
  { dot: string; badge: string; label: string }
> = {
  Available: {
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    label: "Available",
  },
  Busy: {
    dot: "bg-orange-400",
    badge: "bg-orange-50 text-orange-700 ring-orange-200",
    label: "Busy",
  },
  Offline: {
    dot: "bg-slate-400",
    badge: "bg-slate-100 text-slate-500 ring-slate-200",
    label: "Offline",
  },
};

export function AvailabilityBadge({
  status,
  className,
}: {
  status: DoctorAvailabilityStatus;
  className?: string;
}) {
  const cfg = CONFIG[status] ?? CONFIG.Offline;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1",
        cfg.badge,
        className,
      )}
      aria-label={`Doctor is ${cfg.label}`}
    >
      <span
        className={cn("size-1.5 rounded-full", cfg.dot)}
        aria-hidden="true"
      />
      {cfg.label}
    </span>
  );
}
