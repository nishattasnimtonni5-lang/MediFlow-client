"use client";

import { RotateCcw, Search } from "lucide-react";
import {
  BLOOD_DONOR_AVAILABILITY_STATUSES,
  BLOOD_GROUPS,
  type BloodDonorSearchFilters,
} from "@/lib/blood-donors";

export const EMPTY_DONOR_FILTERS: BloodDonorSearchFilters = {
  bloodGroup: "",
  district: "",
  cityArea: "",
  availabilityStatus: "",
};

export function BloodDonorFilters({
  value,
  onChange,
  onApply,
  onReset,
  loading,
}: {
  value: BloodDonorSearchFilters;
  onChange: (next: BloodDonorSearchFilters) => void;
  onApply: () => void;
  onReset: () => void;
  loading: boolean;
}) {
  const hasFilters = Boolean(
    value.bloodGroup ||
      value.district.trim() ||
      value.cityArea.trim() ||
      value.availabilityStatus,
  );

  return (
    <form
      aria-label="Filter blood donors"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Find a matching donor
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Search only shows consented donors who are currently marked
            Available.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
          Signed-in users only
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <label
            htmlFor="donor-filter-blood-group"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Blood group
          </label>
          <select
            id="donor-filter-blood-group"
            value={value.bloodGroup}
            onChange={(event) =>
              onChange({
                ...value,
                bloodGroup: event.target
                  .value as BloodDonorSearchFilters["bloodGroup"],
              })
            }
            disabled={loading}
            className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">All blood groups</option>
            {BLOOD_GROUPS.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="donor-filter-district"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            District
          </label>
          <input
            id="donor-filter-district"
            type="text"
            value={value.district}
            onChange={(event) =>
              onChange({ ...value, district: event.target.value })
            }
            maxLength={80}
            disabled={loading}
            placeholder="e.g. Dhaka"
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="donor-filter-city-area"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            City / Area
          </label>
          <input
            id="donor-filter-city-area"
            type="text"
            value={value.cityArea}
            onChange={(event) =>
              onChange({ ...value, cityArea: event.target.value })
            }
            maxLength={80}
            disabled={loading}
            placeholder="e.g. Dhanmondi"
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="donor-filter-availability"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Availability
          </label>
          <select
            id="donor-filter-availability"
            value={value.availabilityStatus}
            onChange={(event) =>
              onChange({
                ...value,
                availabilityStatus: event.target
                  .value as BloodDonorSearchFilters["availabilityStatus"],
              })
            }
            disabled={loading}
            className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">All listed donors</option>
            {BLOOD_DONOR_AVAILABILITY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Search className="size-4" aria-hidden="true" />
          {loading ? "Searching..." : "Search donors"}
        </button>
        {hasFilters && (
          <button
            type="button"
            onClick={onReset}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </form>
  );
}
