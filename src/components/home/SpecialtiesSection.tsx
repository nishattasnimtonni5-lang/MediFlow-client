import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  HeartPulse,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { DEPARTMENTS, departmentHref } from "@/lib/departments";

const DEPARTMENT_CONTENT: Record<string, { description: string; icon: typeof HeartPulse }> = {
  Cardiology: {
    description:
      "Heart health checkups, blood pressure management, and preventive cardiovascular care.",
    icon: HeartPulse,
  },
  Neurology: {
    description:
      "Evaluation and care for migraines, nerve conditions, memory, and neurological health.",
    icon: Brain,
  },
  Pediatrics: {
    description:
      "Compassionate growth monitoring, immunizations, and care for infants and children.",
    icon: Baby,
  },
  Dermatology: {
    description:
      "Comprehensive skin, hair, and nail consultations for acute and chronic concerns.",
    icon: Sparkles,
  },
  Orthopedics: {
    description:
      "Joint, bone, spine, and sports injury care tailored to restoring mobility.",
    icon: Bone,
  },
  "General Medicine": {
    description:
      "Everyday illness, preventive checkups, chronic condition management, and referrals to specialists.",
    icon: Stethoscope,
  },
};

/** Interactive department cards that jump straight into a filtered specialist search. */
export default function SpecialtiesSection() {
  return (
    <section
      aria-labelledby="specialties-heading"
      className="bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Browse by Department
            </p>
            <h2
              id="specialties-heading"
              className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            >
              Care across trusted clinical departments
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Choose a department to see every verified specialist accepting
              bookings in that specialty.
            </p>
          </div>
          <Link
            href="/departments"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-4 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-100/80"
          >
            View All Departments
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((department) => {
            const content = DEPARTMENT_CONTENT[department];
            const Icon = content.icon;
            return (
              <Link
                key={department}
                href={departmentHref(department)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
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
                  <h3 className="mt-5 text-lg font-semibold text-slate-900">
                    {department}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {content.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700">
                  See specialists
                  <span className="sr-only">in {department}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
