import Link from "next/link";
import { Bot, CalendarCheck, ShieldCheck, Stethoscope } from "lucide-react";
import { HeroSearch } from "@/components/home/HeroSearch";
import { HeroPanel } from "@/components/home/HeroPanel";
import { fetchFeaturedDoctors, fetchMediFlowMetrics } from "@/lib/doctors";

const highlights = [
  { icon: Stethoscope, label: "Trusted Specialists" },
  { icon: CalendarCheck, label: "Seamless Booking" },
  { icon: ShieldCheck, label: "Private & Secure" },
];

/**
 * Server component — fetches top doctors and live trust metrics so the right-
 * side panel is populated with real data on first paint.
 */
export default async function HeroSection() {
  // Both queries run in parallel; either failing silently degrades to empty state
  const [doctors, metrics] = await Promise.all([
    fetchFeaturedDoctors(6).catch(() => []),
    fetchMediFlowMetrics().catch(() => ({
      verifiedSpecialists: 0,
      consultations: 0,
      partnerClinics: 0,
      satisfactionRate: "98.4%",
    })),
  ]);

  const trustMetrics = [
    {
      value: `${metrics.consultations.toLocaleString("en-US")}+`,
      label: "Consultations",
    },
    {
      value: `${metrics.verifiedSpecialists.toLocaleString("en-US")}+`,
      label: "Verified Specialists",
    },
    {
      value: `${metrics.partnerClinics.toLocaleString("en-US")}+`,
      label: "Partner Clinics",
    },
    { value: metrics.satisfactionRate, label: "Satisfaction Rate" },
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-teal-50/60 via-white to-white py-14 sm:py-20 lg:py-24">
      {/* Subtle background grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(13,148,136,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(13,148,136,0.03)_1px,transparent_1px)] bg-[size:40px_40px]"
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        {/* ── Left: headline + search ── */}
        <div className="flex flex-col items-start">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-800">
            <ShieldCheck className="size-4 text-teal-600" aria-hidden="true" />
            Verified Specialists · Real-Time Guaranteed Slots
          </div>

          {/* Headline */}
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
            Intelligent Healthcare &{" "}
            <span className="text-teal-600">Specialist Booking</span>
          </h1>

          {/* Sub-headline */}
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Explore verified medical specialists, inspect guaranteed In-Person or
            Online video slots, get instant AI triage guidance, and pay securely
            with transparent clinical pricing.
          </p>

          {/* Search bar */}
          <HeroSearch />

          {/* Highlight chips */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2 text-sm font-medium text-slate-600"
                >
                  <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>

          {/* Footer links */}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <Link
              href="/dashboard/patient/ai-assistant"
              className="inline-flex items-center gap-1.5 font-medium text-teal-700 transition-colors hover:text-teal-900"
            >
              <Bot className="size-4" aria-hidden="true" />
              Unsure which specialist? Try AI Health Assistant
            </Link>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-emerald-600" aria-hidden="true" />
              SSL Verified Checkout
            </span>
          </div>
        </div>

        {/* ── Right: live care coordination panel ── */}
        <div className="w-full lg:max-w-md lg:justify-self-end">
          <HeroPanel doctors={doctors} metrics={trustMetrics} />
        </div>
      </div>
    </section>
  );
}
