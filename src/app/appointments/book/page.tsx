import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Stethoscope } from "lucide-react";
import { BookingFlow } from "@/components/appointments/BookingFlow";
import { fetchDoctorByDoctorId } from "@/lib/doctors";

export const metadata: Metadata = {
  title: "Book an Appointment | MediFlow",
  description:
    "Pick a published slot with a verified MediFlow specialist, pay the consultation fee instantly, and confirm your consultation.",
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function buildBookingDates(count = 7): Array<{
  iso: string;
  weekdayLabel: string;
  dayLabel: string;
}> {
  const options: Array<{
    iso: string;
    weekdayLabel: string;
    dayLabel: string;
  }> = [];
  const now = new Date();
  for (let offset = 0; offset < count; offset += 1) {
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate(),
    ).padStart(2, "0")}`;
    options.push({
      iso,
      weekdayLabel: WEEKDAYS[date.getDay()],
      dayLabel: `${date.getMonth() + 1}/${date.getDate()}`,
    });
  }
  return options;
}

function BookingSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="h-40 animate-pulse rounded-2xl border border-slate-200/80 bg-white/70" />
      <div className="mt-6 h-64 animate-pulse rounded-2xl border border-slate-200/80 bg-white/70" />
    </div>
  );
}

function doctorIdFrom(params: Record<string, string | string[] | undefined>) {
  const value = params.doctorId;
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

async function BookingContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const doctorId = doctorIdFrom(params);

  if (!doctorId) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-16 text-center sm:px-6 lg:px-8">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
          <Stethoscope className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
          Choose a specialist to book
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          Every specialist profile includes an instant booking link. Pick a
          specialist first, then choose one of their published slots.
        </p>
        <Link
          href="/specialists"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
        >
          Browse specialists
        </Link>
      </div>
    );
  }

  const doctor = await fetchDoctorByDoctorId(doctorId);
  if (!doctor) {
    notFound();
  }

  return <BookingFlow doctor={doctor} dates={buildBookingDates()} />;
}

export default function BookAppointmentPage(
  props: PageProps<"/appointments/book">,
) {
  return (
    <div className="flex flex-col bg-white text-slate-900">
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-teal-50/60 to-white py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            Instant Booking
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Book your consultation
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Pick a published slot, pay the consultation fee instantly, and
            receive your confirmation. Follow-up records stay in your MediFlow
            account.
          </p>
        </div>
      </section>
      <Suspense fallback={<BookingSkeleton />}>
        <BookingContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
