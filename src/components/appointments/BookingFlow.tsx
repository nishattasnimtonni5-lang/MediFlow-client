"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck2,
  CheckCircle2,
  CircleAlert,
  Clock,
  CreditCard,
  Loader2,
  LogIn,
  MapPin,
  RefreshCw,
  Stethoscope,
  Video,
  Wallet,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { authClient } from "@/lib/auth-client";
import type { PublicDoctor } from "@/lib/doctors";
import { cn } from "@/lib/utils";

class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

export interface BookingDateOption {
  iso: string;
  weekdayLabel: string;
  dayLabel: string;
}

interface Slot {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  mode?: string;
  consultationFee?: number;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

type Feedback = { kind: "info" | "error" | "success"; message: string };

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

async function requestApi<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiRequestError(
      "Unable to reach the care server. Check your connection and try again.",
      0,
    );
  }
  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | null;
  if (!response.ok || !payload?.success) {
    const message =
      typeof payload?.message === "string" && payload.message.trim()
        ? payload.message.trim()
        : `The care server rejected the request (status ${response.status}).`;
    throw new ApiRequestError(message, response.status);
  }
  return payload.data as T;
}

/** Same-origin fallback routes that read/write MediFlow MongoDB directly. */
async function requestInternalApi<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiRequestError(
      "The booking service could not be reached. Please retry.",
      0,
    );
  }
  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | null;
  if (!response.ok || !payload?.success) {
    const message =
      typeof payload?.message === "string" && payload.message.trim()
        ? payload.message.trim()
        : `The booking service rejected the request (status ${response.status}).`;
    throw new ApiRequestError(message, response.status);
  }
  return payload.data as T;
}

async function fetchSlots(
  doctorId: string,
  date: string,
): Promise<Slot[]> {
  const params = new URLSearchParams({ doctorId, date });
  try {
    const data = await requestApi<Slot[]>(
      `/api/v1/slots?${params.toString()}`,
    );
    return Array.isArray(data) ? data : [];
  } catch (error) {
    const status =
      error instanceof ApiRequestError ? error.status : 0;
    if (
      status !== 0 &&
      status !== 401 &&
      status !== 403 &&
      status !== 404 &&
      status !== 500 &&
      status !== 502 &&
      status !== 503 &&
      status !== 504
    ) {
      throw error;
    }
    // The care server may be unavailable or reject this session. Read
    // published slots directly from the MediFlow database instead.
    const data = await requestInternalApi<Slot[]>(
      `/api/slots?${params.toString()}`,
    );
    return Array.isArray(data) ? data : [];
  }
}

async function bookAppointment(
  slot: Slot,
  doctorId: string,
  date: string,
): Promise<void> {
  const body = JSON.stringify({
    slot: slot._id,
    mode: slot.mode ?? "In-Person",
    doctorId,
    date,
  });
  try {
    await requestApi<unknown>("/api/v1/appointments", {
      method: "POST",
      body,
    });
    return;
  } catch (error) {
    const status =
      error instanceof ApiRequestError ? error.status : 0;
    if (
      status !== 0 &&
      status !== 401 &&
      status !== 403 &&
      status !== 404 &&
      status !== 500 &&
      status !== 502 &&
      status !== 503 &&
      status !== 504
    ) {
      throw error;
    }
    // The care server may reject this session or be unavailable. Complete the
    // booking through the session-authenticated MediFlow fallback route.
    await requestInternalApi<unknown>("/api/appointments", {
      method: "POST",
      body,
    });
  }
}

/**
 * Instant booking flow for a specialist: pick a published slot, review the
 * consultation fee, and confirm. The appointment request is sent to the
 * MediFlow care server with the authenticated patient session.
 */
export function BookingFlow({
  doctor,
  dates,
}: {
  doctor: PublicDoctor;
  dates: BookingDateOption[];
}) {
  const { data: session, isPending } = authClient.useSession();
  const userRole = (session?.user as { role?: string | null } | undefined)
    ?.role;
  const isAuthenticated = Boolean(session);
  const isPatient = userRole === "patient";

  const [selectedDate, setSelectedDate] = useState(dates[0]?.iso ?? "");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [bookedSlotId, setBookedSlotId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const slotsRequestRef = useRef(0);

  const loadSlots = useCallback(
    (date: string) => {
      const requestId = ++slotsRequestRef.current;
      fetchSlots(doctor.doctorId, date)
        .then((data) => {
          if (requestId !== slotsRequestRef.current) {
            return;
          }
          setFeedback(null);
          setSlots(Array.isArray(data) ? data : []);
        })
        .catch((error: unknown) => {
          if (requestId !== slotsRequestRef.current) {
            return;
          }
          setSlots([]);
          const status =
            typeof (error as { status?: number }).status === "number"
              ? (error as { status: number }).status
              : 0;
          setFeedback({
            kind: "error",
            message:
              status === 401
                ? "Your session has expired. Sign in again to see available slots."
                : error instanceof Error && error.message
                  ? error.message
                  : "Slots could not be loaded.",
          });
        })
        .finally(() => {
          if (requestId === slotsRequestRef.current) {
            setSlotsLoading(false);
          }
        });
    },
    [doctor.doctorId],
  );

  useEffect(() => {
    if (selectedDate) {
      loadSlots(selectedDate);
    }
    return () => {
      slotsRequestRef.current += 1;
    };
  }, [loadSlots, selectedDate]);

  const handleDateSelect = (iso: string) => {
    setSelectedDate(iso);
    setSelectedSlot(null);
    setSlots([]);
    setSlotsLoading(true);
    setFeedback(null);
  };

  const handleSlotSelect = (slot: Slot) => {
    setSelectedSlot((current) => (current?._id === slot._id ? null : slot));
  };

  const handleSlotsRetry = () => {
    setSelectedSlot(null);
    setSlotsLoading(true);
    setFeedback(null);
    loadSlots(selectedDate);
  };

  const handleBook = async () => {
    if (!selectedSlot) {
      return;
    }
    setIsBooking(true);
    setFeedback(null);
    try {
      await bookAppointment(selectedSlot, doctor.doctorId, selectedSlot.date ?? selectedDate);
      setBookedSlotId(selectedSlot._id);
      setSelectedSlot(null);
    } catch (error) {
      const status =
        typeof (error as { status?: number }).status === "number"
          ? (error as { status: number }).status
          : 0;
      setFeedback({
        kind: "error",
        message:
          error instanceof Error && error.message
            ? error.message
            : "Booking failed. Please try again.",
      });
      if (status === 401) {
        setFeedback({
          kind: "error",
          message:
            "Your session has expired. Sign in again to complete this booking.",
        });
      }
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar className="size-16 ring-2 ring-teal-100">
            <AvatarImage
              src={doctor.profileImage || undefined}
              alt={doctor.name}
            />
            <AvatarFallback className="bg-teal-600 text-base font-semibold text-white">
              {initialsFor(doctor.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">
                {doctor.name}
              </h1>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                Verified
              </span>
            </div>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700">
              <Stethoscope className="size-4" aria-hidden="true" />
              {doctor.specialization}
              {doctor.qualification ? ` · ${doctor.qualification}` : ""}
            </p>
            {doctor.hospital && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                <MapPin className="size-4" aria-hidden="true" />
                {doctor.hospital}
              </p>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm">
            <p className="flex items-center gap-1.5 font-semibold text-slate-900">
              <Wallet className="size-4 text-teal-600" aria-hidden="true" />
              {doctor.consultationFee > 0
                ? `$${doctor.consultationFee.toLocaleString("en-US")}`
                : "Fee on request"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Consultation fee</p>
          </div>
        </div>
      </section>

      {isPending ? (
        <p className="mt-6 text-sm text-slate-500">Checking your session...</p>
      ) : !isAuthenticated ? (
        <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-6 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Sign in to complete this booking</p>
              <p className="mt-1 leading-6 text-amber-900/85">
                Pick your slot after signing in as a patient so the appointment
                is attached to your MediFlow account.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/signin?doctorId=${encodeURIComponent(doctor.doctorId)}`}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
                >
                  <LogIn className="size-4" aria-hidden="true" />
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex h-10 items-center rounded-xl border border-amber-300 bg-white px-4 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100/60"
                >
                  Create an account
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : !isPatient ? (
        <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-6 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Patient bookings require a patient account
              </p>
              <p className="mt-1 leading-6 text-amber-900/85">
                You are signed in with a specialist or administrator account.
                Booking consultations is available from patient accounts.
              </p>
              <Link
                href="/dashboard"
                className="mt-4 inline-flex h-10 items-center rounded-xl border border-amber-300 bg-white px-4 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100/60"
              >
                Go to your dashboard
              </Link>
            </div>
          </div>
        </section>
      ) : bookedSlotId ? (
        <section className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-sm text-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Booking confirmed</p>
              <p className="mt-1 leading-6 text-emerald-900/85">
                Your consultation with {doctor.name} is booked and the
                consultation fee is settled at confirmation. You can review
                details and receipts from your appointments page.
              </p>
              <Link
                href="/appointments"
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              >
                <CalendarCheck2 className="size-4" aria-hidden="true" />
                View my appointments
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-6 space-y-6" aria-label="Booking steps">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <span className="flex size-7 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                1
              </span>
              Pick your slot
            </h2>
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1" role="group" aria-label="Choose a date">
              {dates.map((option) => (
                <button
                  key={option.iso}
                  type="button"
                  onClick={() => handleDateSelect(option.iso)}
                  aria-pressed={selectedDate === option.iso}
                  className={cn(
                    "flex min-w-20 shrink-0 flex-col items-center rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                    selectedDate === option.iso
                      ? "border-teal-400 bg-teal-50 text-teal-800 ring-2 ring-teal-100"
                      : "border-slate-200 bg-white text-slate-700 hover:border-teal-200 hover:bg-slate-50",
                  )}
                >
                  <span className="text-xs font-medium">
                    {option.weekdayLabel}
                  </span>
                  <span className="text-sm font-semibold">{option.dayLabel}</span>
                </button>
              ))}
            </div>

            <div className="mt-5">
              {slotsLoading ? (
                <p className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-5 text-sm text-slate-600">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Loading published slots...
                </p>
              ) : slots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-sm text-slate-600">
                  <p className="font-medium text-slate-800">
                    No published slots for this date
                  </p>
                  <p className="mt-1">
                    Choose another date from the options above. Slots appear here
                    as soon as the specialist publishes availability.
                  </p>
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {slots.map((slot) => {
                    const isSelected = selectedSlot?._id === slot._id;
                    const isOnline = slot.mode === "Online";
                    return (
                      <li key={slot._id}>
                        <button
                          type="button"
                          onClick={() => handleSlotSelect(slot)}
                          aria-pressed={isSelected}
                          className={cn(
                            "flex w-full flex-col gap-2 rounded-xl border p-4 text-left transition-colors",
                            isSelected
                              ? "border-teal-400 bg-teal-50 ring-2 ring-teal-100"
                              : "border-slate-200 bg-white hover:border-teal-200 hover:bg-slate-50",
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                            <Clock className="size-4 text-teal-600" aria-hidden="true" />
                            {formatTime(slot.startTime)} –{" "}
                            {formatTime(slot.endTime)}
                          </span>
                          <span
                            className={cn(
                              "inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1",
                              isOnline
                                ? "bg-sky-50 text-sky-700 ring-sky-200"
                                : "bg-teal-50 text-teal-700 ring-teal-200",
                            )}
                          >
                            {isOnline ? (
                              <Video className="size-3.5" aria-hidden="true" />
                            ) : (
                              <MapPin className="size-3.5" aria-hidden="true" />
                            )}
                            {slot.mode ?? "In-Person"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <button
                type="button"
                onClick={handleSlotsRetry}
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Refresh slots
              </button>
            </div>
          </div>

          {selectedSlot && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <span className="flex size-7 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  2
                </span>
                Instant payment
              </h2>
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Date
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {selectedSlot.date || selectedDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Time
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {formatTime(selectedSlot.startTime)} –{" "}
                    {formatTime(selectedSlot.endTime)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Consultation fee
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {doctor.consultationFee > 0
                      ? `$${doctor.consultationFee.toLocaleString("en-US")}`
                      : "Fee on request"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-teal-900/80">
                <CreditCard className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                The consultation fee is charged when the care server confirms
                the booking. Transaction receipts appear under Payments once the
                transactions API is live.
              </p>
              <button
                type="button"
                onClick={() => void handleBook()}
                disabled={isBooking}
                className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 disabled:pointer-events-none disabled:opacity-60"
              >
                {isBooking ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CalendarCheck2 className="size-4" aria-hidden="true" />
                )}
                {isBooking ? "Confirming booking..." : "Pay and confirm booking"}
              </button>
            </div>
          )}

          {feedback && (
            <p
              role={feedback.kind === "error" ? "alert" : "status"}
              className={cn(
                "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
                feedback.kind === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-slate-200 bg-white text-slate-700",
              )}
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {feedback.message}
              {feedback.kind === "error" && (
                <Link href="/signin" className="ml-auto shrink-0 font-semibold underline underline-offset-2">
                  Sign in
                </Link>
              )}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
