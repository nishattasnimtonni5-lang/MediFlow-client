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
        <Avatar className="size-14 shrink-0 ring-2 ring-teal-100">
          <AvatarImage
            src={doctor.profileImage || undefined}
            alt={doctor.name || "Specialist"}
          />
          <AvatarFallback className="bg-teal-600 text-base font-semibold text-white">
            {initialsFor(doctor.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-slate-900">
              {doctor.name || "Specialist"}
            </h3>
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
          {doctor.hospital && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              {doctor.hospital}
            </p>
          )}
        </div>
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

      <div className="mt-4 flex flex-1 items-end">
        <Link
          href={bookingHrefFor(doctor)}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <CalendarPlus className="size-4" aria-hidden="true" />
          Book Appointment
        </Link>
      </div>
    </article>
  );
}
