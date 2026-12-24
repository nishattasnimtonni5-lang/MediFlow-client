import { CheckCircle2, MapPin, Phone } from "lucide-react";
import type { BloodDonorSearchDonor } from "@/lib/blood-donors";
import { cn } from "@/lib/utils";

export function BloodDonorCard({
  donor,
  className,
}: {
  donor: BloodDonorSearchDonor;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-label={`Blood group ${donor.bloodGroup}`}
            className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-base font-bold text-rose-700 ring-1 ring-rose-200"
          >
            {donor.bloodGroup}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Blood group
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              Community donor
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          Available
        </span>
      </div>

      <div className="mt-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
        <p className="flex items-start gap-2 text-sm text-slate-700">
          <MapPin
            className="mt-0.5 size-4 shrink-0 text-teal-600"
            aria-hidden="true"
          />
          <span>
            <span className="block font-semibold text-slate-900">
              {donor.district}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500">
              {donor.cityArea}
            </span>
          </span>
        </p>
      </div>

      <div className="mt-4 flex flex-1 items-end">
        <a
          href={`tel:${donor.contactNumber}`}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          aria-label={`Call donor at ${donor.contactNumber}`}
        >
          <Phone className="size-4" aria-hidden="true" />
          Contact donor · {donor.contactNumber}
        </a>
      </div>
    </article>
  );
}
