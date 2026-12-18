import {
  CalendarCheck2,
  HeartHandshake,
  Hospital,
  ShieldCheck,
  Star,
} from "lucide-react";
import { TestimonialSlider } from "@/components/home/TestimonialSlider";
import { fetchMediFlowMetrics } from "@/lib/doctors";

/**
 * Trust metrics are computed from the live MediFlow MongoDB database where the
 * underlying record exists (specialists, consultations, partner clinics). The
 * satisfaction rate is the reported post-consultation survey figure. Rendered
 * inside a <Suspense> boundary because the reads are uncached.
 */
export default async function TrustSection() {
  const metrics = await fetchMediFlowMetrics();

  const metricItems = [
    {
      icon: CalendarCheck2,
      value: `${metrics.consultations.toLocaleString("en-US")}+`,
      label: "Consultations delivered",
    },
    {
      icon: ShieldCheck,
      value: `${metrics.verifiedSpecialists.toLocaleString("en-US")}+`,
      label: "Verified specialists",
    },
    {
      icon: Hospital,
      value: `${metrics.partnerClinics.toLocaleString("en-US")}+`,
      label: "Partner clinics",
    },
    {
      icon: Star,
      value: metrics.satisfactionRate,
      label: "Patient satisfaction",
    },
  ];

  return (
    <section
      aria-labelledby="trust-heading"
      className="bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            Trusted by Patients
          </p>
          <h2
            id="trust-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Care patients can measure
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Specialist, clinic, and consultation figures are counted live from
            the MediFlow platform database. Satisfaction reflects reported
            post-visit survey feedback.
          </p>
        </div>

        <dl className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metricItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-5 py-5 shadow-xs"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dd className="text-2xl font-bold tracking-tight text-slate-900">
                    {item.value}
                  </dd>
                  <dt className="text-xs font-medium text-slate-600">
                    {item.label}
                  </dt>
                </div>
              </div>
            );
          })}
        </dl>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex h-full flex-col justify-center gap-4 rounded-2xl border border-teal-200/70 bg-teal-50/60 p-6 sm:p-8">
              <HeartHandshake
                className="size-9 text-teal-600"
                aria-hidden="true"
              />
              <h3 className="text-lg font-semibold text-slate-900">
                Feedback shapes our listings
              </h3>
              <p className="text-sm leading-relaxed text-slate-700">
                After every completed consultation, patients rate their visit.
                Ratings and review counts are attached to each specialist
                profile and feed the featured listings shown above, so the
                catalog reflects real patient experience over time.
              </p>
            </div>
          </div>
          <div className="lg:col-span-7">
            <TestimonialSlider />
          </div>
        </div>
      </div>
    </section>
  );
}
