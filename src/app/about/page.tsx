import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  Eye,
  HeartPulse,
  LockKeyhole,
  MessageSquareHeart,
  ShieldCheck,
  Stethoscope,
  Target,
  Hospital,
} from "lucide-react";
import { fetchPartnerClinics } from "@/lib/doctors";

export const metadata: Metadata = {
  title: "About MediFlow",
  description:
    "MediFlow's vision, mission, healthcare advisory structure, partner medical centers, and the clinical standards behind every listing.",
};

const ADVISORY_ROLES = [
  {
    title: "Chief Medical Advisor",
    description:
      "Owns the clinical direction of the platform and signs off on which specialties and services MediFlow lists.",
    icon: Stethoscope,
  },
  {
    title: "Head of Clinical Quality",
    description:
      "Defines verification requirements for specialists and audits listed credentials on a recurring schedule.",
    icon: ClipboardCheck,
  },
  {
    title: "Patient Safety Lead",
    description:
      "Reviews incident reports, escalation paths, and emergency guidance across the patient journey.",
    icon: ShieldCheck,
  },
  {
    title: "Digital Health Lead",
    description:
      "Guides how appointment, prescription, and record data are captured and exchanged between care teams.",
    icon: HeartPulse,
  },
];

const CLINICAL_STANDARDS = [
  {
    title: "Credential verification first",
    description:
      "A specialist only appears in the catalog after the medical operations team verifies identity, qualification, and hospital affiliation.",
    icon: BadgeCheck,
  },
  {
    title: "Transparent pricing",
    description:
      "Consultation fees are published on every specialist profile and charged at the moment of booking, with no hidden add-ons.",
    icon: Award,
  },
  {
    title: "Private by design",
    description:
      "Session-based access control keeps appointments, prescriptions, and records scoped to the patient and treating clinician.",
    icon: LockKeyhole,
  },
  {
    title: "Closed feedback loop",
    description:
      "Post-consultation ratings attach to the specialist profile and influence featured placement, keeping quality visible.",
    icon: MessageSquareHeart,
  },
];

async function PartnerCenters() {
  const clinics = await fetchPartnerClinics();
  return (
    <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {clinics.length === 0 ? (
        <li className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-6 text-sm text-slate-500">
          Partner centers appear here as verified specialists are onboarded.
        </li>
      ) : (
        clinics.map((clinic) => (
          <li
            key={clinic}
            className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-xs"
          >
            <Hospital className="size-4 shrink-0 text-teal-600" aria-hidden="true" />
            {clinic}
          </li>
        ))
      )}
    </ul>
  );
}

export default function AboutPage() {
  return (
    <div className="flex flex-col bg-white text-slate-900">
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-teal-50/60 to-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            About MediFlow
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Coordinated care, built around the patient
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            MediFlow connects patients with verified medical specialists and
            keeps the entire journey in one place: finding the right doctor,
            booking a slot, paying for the visit, and holding on to the
            consultation record afterwards.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="vision-mission-heading"
        className="py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="vision-mission-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Our vision and mission
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 shadow-xs sm:p-8">
              <span className="flex size-11 items-center justify-center rounded-xl bg-teal-600 text-white">
                <Eye className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">
                Vision
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                A healthcare experience where discovering the right specialist,
                booking them, and keeping the resulting records are one
                continuous, trustworthy digital journey instead of a set of
                disconnected phone calls and paper slips.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 shadow-xs sm:p-8">
              <span className="flex size-11 items-center justify-center rounded-xl bg-teal-600 text-white">
                <Target className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">
                Mission
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Give every patient a verified, transparent specialist directory
                with real availability and upfront pricing, while giving care
                teams dependable scheduling, prescription, and record workflows
                they can trust for every consultation.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="advisory-heading"
        className="border-y border-slate-200/70 bg-slate-50/80 py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="advisory-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Healthcare advisory structure
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Clinical governance at MediFlow is led by an advisory structure
            responsible for the standards below. Named advisory members are
            published by the MediFlow operations team.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {ADVISORY_ROLES.map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {role.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {role.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="standards-heading"
        className="py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="standards-heading"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Core clinical standards
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {CLINICAL_STANDARDS.map((standard) => {
              const Icon = standard.icon;
              return (
                <div
                  key={standard.title}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {standard.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {standard.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="partners-heading"
        className="border-t border-slate-200/70 bg-slate-50/80 py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="partners-heading"
            className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            <Building2 className="size-6 text-teal-600" aria-hidden="true" />
            Partner medical centers
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Verified MediFlow specialists currently practice at the following
            centers. This list is generated live from the platform database as
            specialists are onboarded.
          </p>
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-12 animate-pulse rounded-xl border border-slate-200/80 bg-white/70"
                  />
                ))}
              </div>
            }
          >
            <PartnerCenters />
          </Suspense>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/specialists"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
            >
              Browse specialists
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 transition-colors hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-800"
            >
              Contact MediFlow
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
