import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseMedical,
  Building2,
  CalendarClock,
  Clock,
  GraduationCap,
  Smartphone,
  SquarePen,
  Star,
  Stethoscope,
} from "lucide-react";
import { bookingHrefFor } from "@/components/doctors/DoctorCard";
import { AvailabilityBadge } from "@/components/doctors/AvailabilityBadge";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { fetchDoctorDetailsByDoctorId } from "@/lib/doctors";

export const metadata: Metadata = {
  title: "Doctor Details | MediFlow",
  description:
    "View verified specialist qualifications, consultation fees, ratings, and available appointment slots on MediFlow.",
};

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "DR";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatTime(value: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) {
    return value;
  }
  const hour = Number(match[1]);
  const minute = match[2];
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute} ${period}`;
}

function formatSlotDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function DoctorDetailsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
      <div className="mt-6 h-80 animate-pulse rounded-lg border border-slate-200 bg-white" />
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="h-48 animate-pulse rounded-lg border border-slate-200 bg-white" />
        <div className="h-48 animate-pulse rounded-lg border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

async function DoctorDetailsContent({
  params,
}: {
  params: Promise<{ doctorId: string }>;
}) {
  const { doctorId: rawDoctorId } = await params;
  const doctorId = decodeURIComponent(rawDoctorId).trim();

  if (!doctorId) {
    notFound();
  }

  const doctor = await fetchDoctorDetailsByDoctorId(doctorId);
  if (!doctor) {
    notFound();
  }

  const filledStars = Math.round(Math.min(5, Math.max(0, doctor.rating)));
  const ratingText =
    doctor.rating > 0
      ? `Rating: ${doctor.rating.toFixed(1)}/5`
      : "Rating: New (0/5)";

  const credentialLine = [
    doctor.qualification,
    doctor.experienceYears > 0
      ? `${doctor.experienceYears} years experience`
      : "",
    doctor.hospital,
    doctor.city,
  ]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(", ");

  const firstSlot = doctor.upcomingSlots[0];
  const lastSlot = doctor.upcomingSlots[doctor.upcomingSlots.length - 1];
  const scheduleSummary =
    firstSlot && lastSlot
      ? `${formatSlotDate(firstSlot.date)} · ${formatTime(firstSlot.startTime)} to ${formatTime(lastSlot.endTime)} (${doctor.upcomingSlots.length} open slot${doctor.upcomingSlots.length === 1 ? "" : "s"})`
      : "Flexible online & in-person slots — check booking calendar";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/specialists"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-teal-700"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Specialists
        </Link>
        <span className="text-xs font-medium text-slate-500">
          Doctor ID: <span className="font-semibold text-slate-700">{doctor.doctorId}</span>
        </span>
      </div>

      {/* Main Profile Card matching reference layout */}
      <section className="mt-5 rounded-lg border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-[300px] overflow-hidden rounded-md border border-slate-200 bg-slate-50">
              {doctor.profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={doctor.profileImage}
                  alt={doctor.name || "Doctor"}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-teal-50/70 to-slate-100 text-teal-700">
                  <span className="flex size-20 items-center justify-center rounded-full bg-white text-2xl font-bold text-teal-700 shadow-xs ring-1 ring-teal-100">
                    {initialsFor(doctor.name)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Stethoscope className="size-3.5 text-teal-600" aria-hidden="true" />
                    Verified Specialist
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-teal-800 sm:text-3xl">
                {doctor.name || "Specialist"}
              </h1>
              {doctor.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                  <BadgeCheck className="size-3.5" aria-hidden="true" />
                  Verified
                </span>
              )}
              <AvailabilityBadge status={doctor.availabilityStatus} />
            </div>

            <p className="mt-2 flex items-center gap-2 text-base font-semibold text-slate-900">
              <BriefcaseMedical
                className="size-5 shrink-0 text-slate-800"
                aria-hidden="true"
              />
              <span>
                {doctor.specialization || "Medical Specialist"}
              </span>
            </p>

            {credentialLine && (
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {credentialLine}.
              </p>
            )}

            <p className="mt-2.5 text-sm font-medium text-rose-700">
              {doctor.consultationFee > 0 ? (
                <>
                  New patient |{" "}
                  <span className="font-bold">
                    ${doctor.consultationFee.toLocaleString("en-US")}
                  </span>
                  , Follow-up |{" "}
                  <span className="font-bold">
                    ${doctor.consultationFee.toLocaleString("en-US")}
                  </span>
                </>
              ) : (
                "Consultation Fee | Available on request"
              )}
            </p>

            <div className="mt-3 flex flex-col items-start gap-1">
              <div
                className="flex items-center gap-1"
                aria-label={`${doctor.rating.toFixed(1)} out of 5 stars`}
              >
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className={
                      index < filledStars
                        ? "size-4 fill-amber-400 text-amber-400"
                        : "size-4 text-slate-300"
                    }
                    aria-hidden="true"
                  />
                ))}
              </div>
              <a
                href="#doctor-overview"
                className="text-sm font-medium text-teal-700 underline underline-offset-4 hover:text-teal-800"
              >
                {ratingText}
                {doctor.reviewCount > 0 ? ` (${doctor.reviewCount} reviews)` : ""}
              </a>
            </div>

            <div className="mt-6 flex flex-col items-center border-t border-slate-100 pt-5 text-center sm:max-w-md">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={bookingHrefFor(doctor)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-emerald-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  <SquarePen className="size-4" aria-hidden="true" />
                  Book Appointment
                </Link>
                <WishlistButton
                  doctorId={doctor.doctorId}
                  doctorName={doctor.name}
                  variant="button"
                />
              </div>

              {doctor.phone ? (
                <>
                  <p className="mt-2.5 text-sm text-slate-700">Or make a call</p>
                  <a
                    href={`tel:${doctor.phone}`}
                    className="mt-1 inline-flex items-center gap-2 text-2xl font-medium tracking-tight text-sky-600 transition-colors hover:text-sky-700"
                  >
                    <Smartphone
                      className="size-6 shrink-0 text-rose-600"
                      aria-hidden="true"
                    />
                    {doctor.phone}
                  </a>
                </>
              ) : (
                doctor.hospital && (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
                    <Building2
                      className="size-4 text-teal-700"
                      aria-hidden="true"
                    />
                    Chamber: {doctor.hospital}
                  </p>
                )
              )}

              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600 sm:text-sm">
                <Clock className="size-3.5 text-slate-400" aria-hidden="true" />
                <span>{scheduleSummary}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Two summary cards below matching reference layout */}
      <div
        id="doctor-overview"
        className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <section className="overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-xs">
          <div className="border-b border-teal-800/20 bg-teal-700 px-5 py-3 text-white">
            <h2 className="text-sm font-semibold tracking-wide">
              Doctor Overview &amp; Qualifications
            </h2>
          </div>
          <div className="space-y-4 p-5 text-sm text-slate-700">
            <p className="leading-relaxed">
              {doctor.bio ||
                `${doctor.name} is a verified ${doctor.specialization || "medical"} specialist at ${doctor.hospital || "MediFlow"}.`}
            </p>
            <dl className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <GraduationCap className="size-3.5 text-teal-600" aria-hidden="true" />
                  Qualification
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {doctor.qualification || "Verified MD"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <BriefcaseMedical className="size-3.5 text-teal-600" aria-hidden="true" />
                  Experience
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {doctor.experienceYears > 0
                    ? `${doctor.experienceYears} years`
                    : "Experienced specialist"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Building2 className="size-3.5 text-teal-600" aria-hidden="true" />
                  Hospital / Clinic
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {doctor.hospital || "MediFlow Medical Center"}
                  {doctor.city ? `, ${doctor.city}` : ""}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-xs">
          <div className="border-b border-teal-800/20 bg-teal-700 px-5 py-3 text-white">
            <h2 className="text-sm font-semibold tracking-wide">
              Upcoming Appointment Slots
            </h2>
          </div>
          <div className="p-5">
            {doctor.upcomingSlots.length === 0 ? (
              <div className="flex flex-col items-start gap-3 text-sm text-slate-600">
                <p>
                  No open slots are listed for the next few days yet. Open the
                  booking calendar to inspect upcoming availability.
                </p>
                <Link
                  href={bookingHrefFor(doctor)}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-teal-200 bg-teal-50 px-4 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100"
                >
                  <CalendarClock className="size-4" aria-hidden="true" />
                  Check Booking Calendar
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {doctor.upcomingSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {formatSlotDate(slot.date)} · {formatTime(slot.startTime)} –{" "}
                        {formatTime(slot.endTime)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {slot.mode} · Fee ${slot.consultationFee.toLocaleString("en-US")}
                      </p>
                    </div>
                    <Link
                      href={bookingHrefFor(doctor)}
                      className="inline-flex h-8 items-center rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      Book
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function DoctorDetailsPage({
  params,
}: {
  params: Promise<{ doctorId: string }>;
}) {
  return (
    <div className="min-h-[70vh] bg-slate-50/60 text-slate-900">
      <Suspense fallback={<DoctorDetailsSkeleton />}>
        <DoctorDetailsContent params={params} />
      </Suspense>
    </div>
  );
}
