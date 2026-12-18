import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  HeartPulse,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";
import { DEPARTMENTS, departmentHref } from "@/lib/departments";
import { fetchDepartmentSummaries } from "@/lib/doctors";

const DEPARTMENT_ICONS: Record<string, typeof HeartPulse> = {
  Cardiology: HeartPulse,
  Neurology: Brain,
  Pediatrics: Baby,
  Dermatology: Sparkles,
  Orthopedics: Bone,
  "General Medicine": Stethoscope,
};

/** Full department catalog with live specialist counts from MongoDB. */
export default async function DepartmentCatalog() {
  const summaries = await fetchDepartmentSummaries();

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {summaries.map((summary) => {
          const isCanonical = (DEPARTMENTS as readonly string[]).includes(
            summary.specialization,
          );
          const Icon = isCanonical
            ? DEPARTMENT_ICONS[summary.specialization]
            : Stethoscope;
          return (
            <Link
              key={summary.specialization}
              href={
                isCanonical
                  ? departmentHref(summary.specialization)
                  : `/specialists?search=${encodeURIComponent(
                      summary.specialization,
                    )}`
              }
              className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <ArrowRight
                    className="size-4 text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-teal-600"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="mt-5 text-lg font-semibold text-slate-900">
                  {summary.specialization}
                </h2>
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-600">
                  <Users className="size-4 text-teal-600" aria-hidden="true" />
                  {summary.doctorCount} verified specialist
                  {summary.doctorCount === 1 ? "" : "s"}
                </p>
              </div>
              <span className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-800 transition-colors group-hover:border-teal-200 group-hover:bg-teal-50 group-hover:text-teal-800">
                Browse department
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
