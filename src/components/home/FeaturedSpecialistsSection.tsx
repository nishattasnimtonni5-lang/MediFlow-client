import Link from "next/link";
import { ArrowRight, Stethoscope } from "lucide-react";
import { TopDoctorCard } from "@/components/doctors/DoctorCard";
import { fetchFeaturedDoctors } from "@/lib/doctors";

/**
 * Renders top-rated verified doctors straight from the MediFlow MongoDB
 * doctors collection. This component performs uncached database reads, so it is
 * always rendered inside a <Suspense> boundary by the home page.
 */
export default async function FeaturedSpecialistsSection() {
  const doctors = await fetchFeaturedDoctors(8);

  return (
    <section
      aria-labelledby="featured-specialists-heading"
      className="border-y border-slate-200/70 bg-slate-50/80 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="featured-specialists-heading"
            className="text-3xl font-semibold tracking-tight text-teal-700 sm:text-4xl"
          >
            Top Doctors
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Meet some of the top-rated doctors on our platform.
          </p>
        </div>

        {doctors.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
              <Stethoscope className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-semibold text-slate-800">
              No verified doctors are listed yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
              Verified doctors appear here as soon as the MediFlow medical
              operations team publishes them.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {doctors.map((doctor) => (
                <TopDoctorCard key={doctor.id} doctor={doctor} />
              ))}
            </div>
            <div className="mt-10 flex justify-center">
              <Link
                href="/specialists"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-white px-5 text-sm font-semibold text-teal-800 shadow-xs transition-colors hover:bg-teal-50"
              >
                View All Specialists
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
