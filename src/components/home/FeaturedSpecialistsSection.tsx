import Link from "next/link";
import { ArrowRight, Stethoscope } from "lucide-react";
import { DoctorCard } from "@/components/doctors/DoctorCard";
import { fetchFeaturedDoctors } from "@/lib/doctors";

/**
 * Renders top-rated verified specialists straight from the MediFlow MongoDB
 * doctors collection. This component performs uncached database reads, so it is
 * always rendered inside a <Suspense> boundary by the home page.
 */
export default async function FeaturedSpecialistsSection() {
  const doctors = await fetchFeaturedDoctors(6);

  return (
    <section
      aria-labelledby="featured-specialists-heading"
      className="border-y border-slate-200/70 bg-slate-50/80 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Featured Specialists
            </p>
            <h2
              id="featured-specialists-heading"
              className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            >
              Top-rated verified doctors on MediFlow
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Every specialist below is credential-verified by the MediFlow
              medical operations team before being listed for booking.
            </p>
          </div>
          <Link
            href="/specialists"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-4 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-100/80"
          >
            View All Specialists
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {doctors.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
              <Stethoscope className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-semibold text-slate-800">
              No verified specialists are listed yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
              Verified doctors appear here as soon as the MediFlow medical
              operations team publishes them.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
