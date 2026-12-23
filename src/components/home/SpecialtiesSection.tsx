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
  Pill,
  Sparkles,
  Stethoscope,
  Venus,
} from "lucide-react";
import { DEPARTMENTS, DEPARTMENT_IMAGES, departmentHref } from "@/lib/departments";

const DEPARTMENT_CONTENT: Record<
  string,
  { description: string; icon: typeof HeartPulse }
> = {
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
  ENT: {
    description:
      "Care for ear, nose, throat, and sinus conditions.",
    icon: Ear,
  },
  Gynecology: {
    description:
      "Women's reproductive health, pregnancy care, and preventive screenings.",
    icon: Venus,
  },
  "Internal Medicine": {
    description:
      "Adult primary care, preventive health, and chronic condition management.",
    icon: Pill,
  },
  Ophthalmology: {
    description:
      "Eye exams, vision care, and treatment for eye conditions.",
    icon: Eye,
  },
  Psychiatry: {
    description:
      "Assessment and treatment for mental and emotional health concerns.",
    icon: Brain,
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
            const imageSrc = DEPARTMENT_IMAGES[department];

            return (
              <Link
                key={department}
                href={departmentHref(department)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                {/* Department image */}
                <div className="relative h-44 w-full overflow-hidden bg-teal-50">
                  <Image
                    src={imageSrc}
                    alt={`${department} department — MediFlow clinical specialty`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {/* Icon badge overlaid in the bottom-left corner */}
                  <span className="absolute bottom-3 left-3 flex size-10 items-center justify-center rounded-xl bg-white/90 text-teal-700 shadow-xs backdrop-blur-sm">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                </div>

                {/* Text content */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-slate-900">
                        {department}
                      </h3>
                      <ArrowRight
                        className="size-4 shrink-0 text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-teal-600"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {content.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700">
                    See specialists
                    <span className="sr-only">in {department}</span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
