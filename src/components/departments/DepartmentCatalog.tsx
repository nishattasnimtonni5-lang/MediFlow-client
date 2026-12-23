import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  Ear,
  Eye,
  HeartPulse,
  Sparkles,
  Stethoscope,
  Users,
  Venus,
} from "lucide-react";
import { DEPARTMENTS, DEPARTMENT_IMAGES, departmentHref } from "@/lib/departments";
import type { Department } from "@/lib/departments";
import { fetchDepartmentSummaries } from "@/lib/doctors";

const DEPARTMENT_ICONS: Record<string, typeof HeartPulse> = {
  Cardiology: HeartPulse,
  Neurology: Brain,
  Pediatrics: Baby,
  Dermatology: Sparkles,
  Orthopedics: Bone,
  "General Medicine": Stethoscope,
  ENT: Ear,
  Gynecology: Venus,
  "Internal Medicine": Stethoscope,
  Ophthalmology: Eye,
  Psychiatry: Brain,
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
          const imageSrc = isCanonical
            ? DEPARTMENT_IMAGES[summary.specialization as Department]
            : null;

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
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              {/* Department image — shown when available; icon-only fallback otherwise */}
              {imageSrc ? (
                <div className="relative h-44 w-full overflow-hidden bg-teal-50">
                  <Image
                    src={imageSrc}
                    alt={`${summary.specialization} department — MediFlow clinical specialty`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 left-3 flex size-10 items-center justify-center rounded-xl bg-white/90 text-teal-700 shadow-xs backdrop-blur-sm">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                </div>
              ) : (
                <div className="flex h-44 w-full items-center justify-center bg-teal-50">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-600">
                    <Icon className="size-7" aria-hidden="true" />
                  </span>
                </div>
              )}

              {/* Text content */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {summary.specialization}
                    </h2>
                    <ArrowRight
                      className="size-4 shrink-0 text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-teal-600"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-slate-600">
                    <Users className="size-4 text-teal-600" aria-hidden="true" />
                    {summary.doctorCount} verified specialist
                    {summary.doctorCount === 1 ? "" : "s"}
                  </p>
                </div>
                <span className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-medium text-slate-800 transition-colors group-hover:border-teal-200 group-hover:bg-teal-50 group-hover:text-teal-800">
                  Browse department
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
