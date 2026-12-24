import Link from "next/link";
import {
  BadgeCheck,
  CalendarPlus,
  GraduationCap,
  MapPin,
  Star,
  Stethoscope,
  Wallet,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { AvailabilityBadge } from "@/components/doctors/AvailabilityBadge";
import type { PublicDoctor } from "@/lib/doctors";
import { cn } from "@/lib/utils";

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

export function bookingHrefFor(doctor: Pick<PublicDoctor, "doctorId">): string {
  return `/appointments/book?doctorId=${encodeURIComponent(doctor.doctorId)}`;
}

export function detailsHrefFor(doctor: Pick<PublicDoctor, "doctorId">): string {
  return `/specialists/${encodeURIComponent(doctor.doctorId)}`;
}

export function TopDoctorCard({
  doctor,
  className,
}: {
  doctor: PublicDoctor;
  className?: string;
}) {
  const locationLabel = [doctor.hospital, doctor.city]
    .filter((value): value is string => Boolean(value && value.trim()))
    .join(", ");
  const detailsSummary = [
    doctor.qualification,
    locationLabel,
    doctor.bio,
  ]
    .filter((value): value is string => Boolean(value && value.trim()))
    .join(" · ");

  return (
    <div className={cn("group relative h-full", className)}>
      <Link
        href={detailsHrefFor(doctor)}
        className="flex h-full flex-col rounded-lg border border-slate-200/90 bg-white p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md border border-slate-100 bg-slate-50">
          {doctor.profileImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={doctor.profileImage}
              alt={doctor.name || "Doctor"}
              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-teal-50/70 to-slate-100/90 text-teal-700">
              <span className="flex size-16 items-center justify-center rounded-full bg-white text-xl font-bold text-teal-700 shadow-xs ring-1 ring-teal-100">
                {initialsFor(doctor.name)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Stethoscope className="size-3.5 text-teal-600" aria-hidden="true" />
                Verified Specialist
              </span>
            </div>
          )}
        </div>

        <div className="mt-3.5 flex flex-1 flex-col">
          <h3 className="truncate pr-9 text-base font-bold text-slate-900 transition-colors group-hover:text-teal-700">
            {doctor.name || "Specialist"}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm font-medium text-rose-700">
            {doctor.specialization
              ? `${doctor.specialization} Specialist`
              : "Medical Specialist"}
          </p>
          <div className="mt-1.5">
            <AvailabilityBadge status={doctor.availabilityStatus} />
          </div>
          {detailsSummary && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
              {detailsSummary}
            </p>
          )}
        </div>
      </Link>
      <WishlistButton
        doctorId={doctor.doctorId}
        doctorName={doctor.name}
        className="absolute right-6 top-6 z-10"
      />
    </div>
  );
}

export function DoctorCard({
  doctor,
  className,
  compact = false,
}: {
  doctor: PublicDoctor;
  className?: string;
  compact?: boolean;
}) {
  const experienceLabel =
    doctor.experienceYears > 0 ? `${doctor.experienceYears} yrs exp.` : "";
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-start gap-3.5">
        <Link
          href={detailsHrefFor(doctor)}
          aria-label={`View profile for ${doctor.name || "Specialist"}`}
          className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <Avatar className="size-14 ring-2 ring-teal-100 transition-all hover:ring-teal-300">
            <AvatarImage
              src={doctor.profileImage || undefined}
              alt={doctor.name || "Specialist"}
            />
            <AvatarFallback className="bg-teal-600 text-base font-semibold text-white">
              {initialsFor(doctor.name)}
            </AvatarFallback>
          </Avatar>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={detailsHrefFor(doctor)}
              className="truncate text-base font-semibold text-slate-900 transition-colors hover:text-teal-700"
            >
              {doctor.name || "Specialist"}
            </Link>
            {doctor.isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                Verified
              </span>
            )}
            {doctor.isFeatured && (
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700 ring-1 ring-teal-200">
                Featured
              </span>
            )}
            <AvailabilityBadge status={doctor.availabilityStatus} />
          </div>
          <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700">
            <Stethoscope className="size-4 shrink-0" aria-hidden="true" />
            {doctor.specialization || "Specialist"}
          </p>
          {doctor.qualification && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <GraduationCap className="size-3.5 shrink-0" aria-hidden="true" />
              {doctor.qualification}
              {experienceLabel ? ` · ${experienceLabel}` : ""}
            </p>
          )}
          {(doctor.hospital || doctor.city) && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              {doctor.hospital}
              {doctor.hospital && doctor.city ? ", " : ""}
              {doctor.city}
            </p>
          )}
        </div>
        <WishlistButton
          doctorId={doctor.doctorId}
          doctorName={doctor.name}
          className="shrink-0"
        />
      </div>

      {!compact && doctor.bio && (
        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {doctor.bio}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-sm">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
          <Wallet className="size-4 text-teal-600" aria-hidden="true" />
          {doctor.consultationFee > 0
            ? `$${doctor.consultationFee.toLocaleString("en-US")} / visit`
            : "Fee on request"}
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-600">
          <Star
            className="size-4 fill-amber-400 text-amber-400"
            aria-hidden="true"
          />
          {doctor.rating > 0 ? doctor.rating.toFixed(1) : "New"}
          {doctor.reviewCount > 0 ? ` (${doctor.reviewCount})` : ""}
        </span>
      </div>

      <div className="mt-4 flex flex-1 items-end gap-2.5">
        <Link
          href={detailsHrefFor(doctor)}
          className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:border-teal-200 hover:bg-teal-50/60 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          Details
        </Link>
        <Link
          href={bookingHrefFor(doctor)}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <CalendarPlus className="size-4" aria-hidden="true" />
          Book Appointment
        </Link>
      </div>
    </article>
  );
}
