import Link from "next/link";
import { Bookmark, Stethoscope } from "lucide-react";
import { DoctorCard } from "@/components/doctors/DoctorCard";
import { DEPARTMENTS } from "@/lib/departments";
import {
  fetchDoctorCatalog,
  type DoctorCatalogFilters,
} from "@/lib/doctors";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const FEE_OPTIONS = [
  { value: "", label: "Any fee" },
  { value: "0-500", label: "Up to ৳500" },
  { value: "500-1000", label: "৳500 – ৳1,000" },
  { value: "1000-max", label: "৳1,000 and above" },
] as const;

const SORT_OPTIONS = [
  { value: "rating-desc", label: "Top rated" },
  { value: "fee-asc", label: "Fee: low to high" },
  { value: "fee-desc", label: "Fee: high to low" },
  { value: "experience-desc", label: "Most experienced" },
  { value: "name-asc", label: "Name: A to Z" },
] as const;

function singleValue(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function feeRange(fee: string): { minFee?: number; maxFee?: number } {
  switch (fee) {
    case "0-500":
      return { maxFee: 500 };
    case "500-1000":
      return { minFee: 500, maxFee: 1000 };
    case "1000-max":
      return { minFee: 1000 };
    default:
      return {};
  }
}

/** Renders the full specialist catalog with URL-driven filters. */
export default async function SpecialistCatalog({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const search = singleValue(params, "search");
  const specialty = singleValue(params, "specialty");
  const city = singleValue(params, "city");
  const fee = singleValue(params, "fee");
  const sort = singleValue(params, "sort") || "rating-desc";

  const filters: DoctorCatalogFilters = {
    search,
    specialty,
    city,
    sort,
    ...feeRange(fee),
  };
  const doctors = await fetchDoctorCatalog(filters);
  const hasFilters = Boolean(
    search || specialty || city || fee || sort !== "rating-desc",
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mb-4 flex justify-end">
        <Link
          href="/saved-specialists"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-teal-200 hover:bg-teal-50/60 hover:text-teal-800"
        >
          <Bookmark className="size-4" aria-hidden="true" />
          Saved specialists
        </Link>
      </div>
      <form
        method="get"
        action="/specialists"
        aria-label="Filter specialists"
        className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
      >
        <div className="lg:col-span-2">
          <label
            htmlFor="filter-search"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Search
          </label>
          <input
            id="filter-search"
            name="search"
            type="search"
            defaultValue={search}
            placeholder="Name, hospital, or doctor ID"
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          />
        </div>
        <div>
          <label
            htmlFor="filter-specialty"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Department
          </label>
          <select
            id="filter-specialty"
            name="specialty"
            defaultValue={specialty.toLowerCase()}
            className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          >
            <option value="">All departments</option>
            {DEPARTMENTS.map((department) => (
              <option key={department} value={department.toLowerCase()}>
                {department}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-city"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            City / clinic
          </label>
          <input
            id="filter-city"
            name="city"
            type="text"
            defaultValue={city}
            placeholder="City or hospital"
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          />
        </div>
        <div>
          <label
            htmlFor="filter-fee"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Consultation fee
          </label>
          <select
            id="filter-fee"
            name="fee"
            defaultValue={fee}
            className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          >
            {FEE_OPTIONS.map((option) => (
              <option key={option.value || "any"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <label
              htmlFor="filter-sort"
              className="text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Sort by
            </label>
            <select
              id="filter-sort"
              name="sort"
              defaultValue={sort}
              className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-medium text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              Apply filters
            </button>
            {hasFilters && (
              <Link
                href="/specialists"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Reset
              </Link>
            )}
          </div>
        </div>
      </form>

      <p className="mt-6 text-sm font-medium text-slate-600" aria-live="polite">
        {doctors.length === 0
          ? "No specialists match these filters."
          : `${doctors.length} specialist${
              doctors.length === 1 ? "" : "s"
            } found`}
      </p>

      {doctors.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            <Stethoscope className="size-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-semibold text-slate-800">
            No specialists match your filters
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
            Try widening the fee range, clearing the city filter, or browsing
            all departments.
          </p>
          <Link
            href="/specialists"
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl border border-teal-200 bg-teal-50/70 px-4 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-100/80"
          >
            Clear all filters
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {doctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      )}
    </div>
  );
}
