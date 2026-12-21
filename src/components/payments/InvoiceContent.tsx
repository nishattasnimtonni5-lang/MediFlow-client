"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock,
  CreditCard,
  Download,
  HeartPulse,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Printer,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Video,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

type Phase = "loading" | "polling" | "success" | "error";

interface VerifyData {
  appointmentId?: string;
  status?: string;
  stripeStatus?: string | null;
  paid?: boolean;
  verified?: boolean;
}

interface PaymentRecord {
  _id?: string;
  appointment?: string;
  doctor?: string;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  amountTotal?: number;
  currency?: string;
  status?: string;
  paidAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface AppointmentDoctor {
  _id?: string;
  doctorId?: string;
  name?: string;
  specialization?: string;
  qualification?: string;
  hospital?: string;
}

interface AppointmentRecord {
  _id: string;
  doctor?: AppointmentDoctor | null;
  doctorId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  consultationFee?: number;
  mode?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

const POLL_INTERVAL_MS = 3_000;
const MAX_POLL_ELAPSED_MS = 60_000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function singleValue(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function formatDate(value?: string | null): string {
  if (!value) {
    return "—";
  }
  if (DATE_PATTERN.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (!Number.isNaN(date.getTime())) {
      return `${WEEKDAYS[date.getDay()]}, ${MONTHS[month - 1]} ${day}, ${year}`;
    }
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value?: string | null): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatTime(value?: string): string {
  if (!value || !TIME_PATTERN.test(value)) {
    return value || "—";
  }
  const [hour, minute] = value.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
}

function formatCurrencyAmount(amount: number, currency?: string): string {
  const code = (currency || "usd").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

function formatStripeAmount(amountTotal: number, currency?: string): string {
  return formatCurrencyAmount(amountTotal / 100, currency);
}

function titleCase(value?: string | null): string {
  if (!value) {
    return "—";
  }
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

async function fetchPaymentRecord(
  sessionId: string,
  appointmentId: string,
  signal: AbortSignal,
): Promise<PaymentRecord | null> {
  const response = await fetch("/api/v1/payments/my", {
    credentials: "include",
    cache: "no-store",
    signal,
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<PaymentRecord[]>
    | null;
  if (!response.ok || !payload?.success || !Array.isArray(payload.data)) {
    throw new Error("Payment details could not be loaded.");
  }
  return (
    payload.data.find((payment) => payment.stripeSessionId === sessionId) ??
    payload.data.find(
      (payment) => String(payment.appointment ?? "") === appointmentId,
    ) ??
    null
  );
}

async function fetchAppointmentById(
  appointmentId: string,
  signal: AbortSignal,
): Promise<AppointmentRecord | null> {
  try {
    const response = await fetch(
      `/api/v1/appointments/${encodeURIComponent(appointmentId)}`,
      {
        credentials: "include",
        cache: "no-store",
        signal,
        headers: { Accept: "application/json" },
      },
    );
    const payload = (await response.json().catch(() => null)) as
      | ApiEnvelope<AppointmentRecord>
      | null;
    if (
      response.ok &&
      payload?.success &&
      payload.data &&
      typeof payload.data._id === "string"
    ) {
      return payload.data;
    }
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
  }

  // Same-origin fallback when the care server is unreachable.
  try {
    const response = await fetch("/api/appointments", {
      credentials: "include",
      cache: "no-store",
      signal,
      headers: { Accept: "application/json" },
    });
    const payload = (await response.json().catch(() => null)) as
      | ApiEnvelope<AppointmentRecord[]>
      | null;
    if (response.ok && payload?.success && Array.isArray(payload.data)) {
      return (
        payload.data.find((appointment) => appointment._id === appointmentId) ??
        null
      );
    }
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
  }

  return null;
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-xs font-medium text-slate-500">{label}</dt>
      <dd
        className={cn(
          "min-w-0 break-words text-sm font-medium text-slate-900 sm:text-right",
          mono && "font-mono text-xs text-slate-700",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export function InvoiceContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = use(searchParams);
  const sessionId = singleValue(params, "session_id");

  const { data: authSession, isPending: sessionPending } =
    authClient.useSession();
  const user = authSession?.user as
    | {
        name?: string | null;
        email?: string | null;
        phone?: string | null;
      }
    | undefined;

  const [phase, setPhase] = useState<Phase>(() =>
    sessionId ? "loading" : "error",
  );
  const [errorMessage, setErrorMessage] = useState(() =>
    sessionId ? "" : "No payment session found in the URL.",
  );
  const [appointmentId, setAppointmentId] = useState("");
  const [verifyData, setVerifyData] = useState<VerifyData | null>(null);
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [appointment, setAppointment] = useState<AppointmentRecord | null>(
    null,
  );
  const [detailsLoaded, setDetailsLoaded] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let activeController: AbortController | null = null;
    const startedAt = Date.now();

    const verifyPayment = async (knownAppointmentId?: string) => {
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        const response = await fetch(
          `/api/v1/payments/verify?session_id=${encodeURIComponent(sessionId)}`,
          { credentials: "include", signal: controller.signal },
        );
        const payload = (await response.json().catch(() => null)) as
          | ApiEnvelope<VerifyData>
          | null;
        if (cancelled) {
          return;
        }

        if (!response.ok || !payload?.success) {
          setErrorMessage(
            payload?.message ?? "Could not verify this payment session.",
          );
          setPhase("error");
          return;
        }

        const data = payload.data;
        const resolvedAppointmentId =
          data?.appointmentId ?? knownAppointmentId ?? "";
        const appointmentStatus = data?.status;
        const paid = Boolean(data?.paid);
        const verified = Boolean(data?.verified);

        setVerifyData(data ?? null);
        if (resolvedAppointmentId) {
          setAppointmentId(resolvedAppointmentId);
        }

        if ((verified && paid) || appointmentStatus === "Confirmed") {
          setPhase("success");
          return;
        }

        if (appointmentStatus === "Cancelled") {
          setErrorMessage(
            "This appointment was cancelled and payment was not completed.",
          );
          setPhase("error");
          return;
        }

        if (appointmentStatus === "AwaitingPayment" && !paid) {
          if (Date.now() - startedAt >= MAX_POLL_ELAPSED_MS) {
            setErrorMessage(
              "Payment is still being processed. Please check your appointments page to confirm the booking.",
            );
            setPhase("error");
            return;
          }
          setPhase("polling");
          timer = setTimeout(() => {
            void verifyPayment(resolvedAppointmentId);
          }, POLL_INTERVAL_MS);
          return;
        }

        setErrorMessage(
          payload.message ??
            "Payment was not completed. Your appointment was not booked.",
        );
        setPhase("error");
      } catch (error) {
        if (cancelled) {
          return;
        }
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        const elapsed = Date.now() - startedAt;
        if (knownAppointmentId && elapsed < MAX_POLL_ELAPSED_MS) {
          setPhase("polling");
          timer = setTimeout(() => {
            void verifyPayment(knownAppointmentId);
          }, POLL_INTERVAL_MS);
          return;
        }
        setErrorMessage(
          "Could not reach the server. Check your appointments page to see if the booking was confirmed.",
        );
        setPhase("error");
      }
    };

    void verifyPayment();

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
      activeController?.abort();
    };
  }, [sessionId]);

  useEffect(() => {
    if (phase !== "success" || !sessionId || !appointmentId) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const loadDetails = async () => {
      const [paymentResult, appointmentResult] = await Promise.allSettled([
        fetchPaymentRecord(sessionId, appointmentId, controller.signal),
        fetchAppointmentById(appointmentId, controller.signal),
      ]);
      if (cancelled) {
        return;
      }

      if (paymentResult.status === "fulfilled") {
        setPayment(paymentResult.value);
      }
      if (appointmentResult.status === "fulfilled") {
        setAppointment(appointmentResult.value);
      }

      if (
        paymentResult.status === "rejected" ||
        appointmentResult.status === "rejected" ||
        (appointmentResult.status === "fulfilled" &&
          !appointmentResult.value)
      ) {
        setDetailsError(
          "Some invoice details could not be loaded. Your verified payment status is still shown below.",
        );
      }
      setDetailsLoaded(true);
    };

    void loadDetails();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [phase, sessionId, appointmentId]);

  const amount = useMemo(() => {
    if (
      payment &&
      typeof payment.amountTotal === "number" &&
      Number.isFinite(payment.amountTotal)
    ) {
      return formatStripeAmount(payment.amountTotal, payment.currency);
    }
    if (
      appointment &&
      typeof appointment.consultationFee === "number" &&
      Number.isFinite(appointment.consultationFee) &&
      appointment.consultationFee >= 0
    ) {
      return formatCurrencyAmount(
        appointment.consultationFee,
        payment?.currency,
      );
    }
    return null;
  }, [payment, appointment]);

  if (phase === "loading" || phase === "polling") {
    return (
      <div className="flex min-h-96 items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-slate-600 shadow-xs">
        <Loader2
          className="size-6 animate-spin text-teal-600"
          aria-hidden="true"
        />
        <span className="ml-3 text-sm font-medium">
          {phase === "loading"
            ? "Verifying your payment…"
            : "Payment still processing — preparing your invoice…"}
        </span>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="mx-auto max-w-xl">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center shadow-xs">
          <CircleAlert
            className="mx-auto size-12 text-amber-500"
            aria-hidden="true"
          />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            Invoice unavailable
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            {errorMessage}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/appointments"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
            >
              <CalendarDays className="size-4" aria-hidden="true" />
              View my appointments
            </Link>
            <Link
              href="/"
              className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const doctor = appointment?.doctor;
  const doctorName = doctor?.name?.trim() || "your specialist";
  const specialization = doctor?.specialization?.trim();
  const qualification = doctor?.qualification?.trim();
  const hospital = doctor?.hospital?.trim();
  const mode = appointment?.mode || "Consultation";
  const isOnline = mode === "Online";
  const appointmentDate = appointment?.date || "";
  const startTime = formatTime(appointment?.startTime);
  const endTime = formatTime(appointment?.endTime);
  const timeRange =
    appointment?.startTime && appointment?.endTime
      ? `${startTime} – ${endTime}`
      : startTime !== "—"
        ? startTime
        : "—";
  const appointmentStatus =
    appointment?.status || verifyData?.status || "Confirmed";
  const detailsLoading = !detailsLoaded;
  const paidAt =
    payment?.paidAt || payment?.updatedAt || appointment?.updatedAt || "";
  const invoiceNumber = payment?._id
    ? `INV-${String(payment._id).slice(-8).toUpperCase()}`
    : `INV-${appointmentId.slice(-8).toUpperCase()}`;
  const invoiceDate = formatDate(paidAt || appointment?.createdAt);
  const patientName = user?.name?.trim() || "MediFlow patient";
  const patientEmail = user?.email?.trim();
  const patientPhone = user?.phone?.trim();
  const displayAmount = amount ?? (detailsLoading ? "Loading…" : "—");
  const sessionReference =
    payment?.stripeSessionId || sessionId || appointmentId || "—";
  const paymentIntent = payment?.stripePaymentIntentId?.trim();
  const doctorRegistrationNumber =
    doctor?.doctorId?.trim() || appointment?.doctorId?.trim() || "—";

  const consultationFeeValue =
    appointment &&
    typeof appointment.consultationFee === "number" &&
    Number.isFinite(appointment.consultationFee) &&
    appointment.consultationFee >= 0
      ? appointment.consultationFee
      : null;
  const paidAmountValue =
    payment &&
    typeof payment.amountTotal === "number" &&
    Number.isFinite(payment.amountTotal)
      ? payment.amountTotal / 100
      : null;
  const consultationFeeDisplay =
    consultationFeeValue !== null
      ? formatCurrencyAmount(consultationFeeValue, payment?.currency)
      : displayAmount;
  const adjustmentValue =
    consultationFeeValue !== null && paidAmountValue !== null
      ? Math.round((paidAmountValue - consultationFeeValue) * 100) / 100
      : null;
  const hasAdjustment =
    adjustmentValue !== null && Math.abs(adjustmentValue) > 0.005;

  const handleDownloadInvoicePdf = async () => {
    if (!sessionId || pdfLoading) {
      return;
    }

    setPdfLoading(true);
    setPdfError(null);

    try {
      const response = await fetch(
        `/api/v1/payments/invoice/pdf?session_id=${encodeURIComponent(sessionId)}&download=1`,
        {
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/pdf" },
        },
      );

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { message?: string }
          | null;
        const message =
          response.status === 401
            ? "Please sign in again to download your invoice."
            : response.status === 403
              ? "Only the patient who paid for this appointment can download its invoice."
              : payload?.message?.trim() ||
                "Could not generate the invoice PDF. Please try again.";
        throw new Error(message);
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filenameMatch = /filename="?([^";]+)"?/i.exec(disposition);
      const filename =
        filenameMatch?.[1]?.trim() ||
        `MediFlow-Invoice-${invoiceNumber}.pdf`;
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } catch (downloadError) {
      setPdfError(
        downloadError instanceof Error && downloadError.message.trim()
          ? downloadError.message
          : "Could not download the invoice PDF. Please try again.",
      );
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/appointments"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to appointments
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Printer className="size-4" aria-hidden="true" />
            Print
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadInvoicePdf()}
            disabled={pdfLoading || !sessionId}
            aria-busy={pdfLoading}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {pdfLoading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="size-4" aria-hidden="true" />
            )}
            {pdfLoading ? "Preparing PDF…" : "Download PDF invoice"}
          </button>
        </div>
      </div>

      {pdfError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-800 print:hidden"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{pdfError}</span>
        </div>
      )}

      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none">
        <div className="border-b border-emerald-200 bg-emerald-50 px-6 py-5 sm:px-10">
          <div className="flex flex-wrap items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-emerald-950">
                Payment successful
              </p>
              <p className="mt-1 text-sm leading-relaxed text-emerald-800">
                Your payment{amount ? ` of ${amount}` : ""} has been verified and
                confirmed. Your consultation appointment is booked.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              Paid
            </span>
          </div>
        </div>

        <div className="px-6 py-8 sm:px-10 sm:py-10">
          {detailsError && (
            <div
              role="status"
              className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <span>{detailsError}</span>
            </div>
          )}

          <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
                <HeartPulse className="size-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-lg font-bold tracking-tight text-slate-950">
                  MediFlow
                </p>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal-700">
                  Payment Invoice
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm sm:text-right">
              <dt className="text-slate-500">Invoice no.</dt>
              <dd className="font-mono text-xs font-semibold text-slate-900 sm:text-right">
                {invoiceNumber}
              </dd>
              <dt className="text-slate-500">Invoice date</dt>
              <dd className="font-medium text-slate-900">{invoiceDate}</dd>
              <dt className="text-slate-500">Status</dt>
              <dd className="font-semibold text-emerald-700">Paid</dd>
            </dl>
          </header>

          <div className="mt-8 grid gap-6 rounded-xl border border-slate-200 bg-slate-50/60 p-5 sm:grid-cols-2">
            <section>
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <UserRound className="size-3.5" aria-hidden="true" />
                Billed to
              </h2>
              <div className="mt-2.5 space-y-1.5 text-sm">
                <p className="font-semibold text-slate-900">
                  {sessionPending ? "Loading patient details…" : patientName}
                </p>
                {patientEmail && (
                  <p className="flex items-center gap-1.5 break-all text-slate-600">
                    <Mail
                      className="size-3.5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    {patientEmail}
                  </p>
                )}
                {patientPhone && (
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <Phone
                      className="size-3.5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    {patientPhone}
                  </p>
                )}
              </div>
            </section>

            <section>
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Stethoscope className="size-3.5" aria-hidden="true" />
                Consultation provided by
              </h2>
              <div className="mt-2.5 space-y-1.5 text-sm">
                <p className="font-semibold text-slate-900">
                  {detailsLoading && !appointment
                    ? "Loading consultation details…"
                    : doctorName}
                </p>
                {(specialization || qualification) && (
                  <p className="text-slate-600">
                    {[specialization, qualification]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                {hospital && (
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <MapPin
                      className="size-3.5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    {hospital}
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  Doctor registration no.:{" "}
                  <span className="font-mono font-semibold text-slate-700">
                    {doctorRegistrationNumber}
                  </span>
                </p>
              </div>
            </section>
          </div>

          <section className="mt-8" aria-label="Invoice line items">
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Description
                    </th>
                    <th scope="col" className="px-4 py-3 text-center">
                      Qty
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-slate-200 align-top">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-900">
                        Consultation with {doctorName}
                      </p>
                      {specialization && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {specialization}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays
                            className="size-3.5 text-teal-600"
                            aria-hidden="true"
                          />
                          {appointmentDate
                            ? formatDate(appointmentDate)
                            : "Date unavailable"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock
                            className="size-3.5 text-teal-600"
                            aria-hidden="true"
                          />
                          {timeRange}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          {isOnline ? (
                            <Video
                              className="size-3.5 text-sky-600"
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin
                              className="size-3.5 text-teal-600"
                              aria-hidden="true"
                            />
                          )}
                          {mode}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center text-slate-600">1</td>
                    <td className="px-4 py-4 text-right font-semibold text-slate-900">
                      {consultationFeeDisplay}
                    </td>
                  </tr>
                  {hasAdjustment && adjustmentValue !== null && (
                    <tr className="border-t border-slate-200 align-top">
                      <td className="px-4 py-3.5 text-sm text-slate-700" colSpan={2}>
                        {adjustmentValue > 0
                          ? "Additional charges / adjustment"
                          : "Discount / adjustment"}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                        {adjustmentValue > 0
                          ? formatCurrencyAmount(
                              adjustmentValue,
                              payment?.currency,
                            )
                          : `-${formatCurrencyAmount(
                              Math.abs(adjustmentValue),
                              payment?.currency,
                            )}`}
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="border-t border-slate-200 bg-slate-50/80">
                  <tr>
                    <td
                      colSpan={2}
                      className="px-4 py-3.5 text-right text-sm font-medium text-slate-600"
                    >
                      Total paid
                    </td>
                    <td className="px-4 py-3.5 text-right text-base font-bold text-slate-950">
                      {displayAmount}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <CreditCard
                  className="size-4 text-teal-600"
                  aria-hidden="true"
                />
                Payment information
              </h2>
              <dl className="mt-4 space-y-3">
                <DetailRow
                  label="Payment status"
                  value={
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      <CheckCircle2
                        className="size-3.5"
                        aria-hidden="true"
                      />
                      Paid
                    </span>
                  }
                />
                <DetailRow label="Payment method" value="Stripe Checkout" />
                <DetailRow
                  label="Payment date"
                  value={formatDateTime(paidAt || undefined)}
                />
                <DetailRow
                  label="Amount paid"
                  value={displayAmount}
                />
                <DetailRow
                  label="Stripe session"
                  value={sessionReference}
                  mono
                />
                {paymentIntent && (
                  <DetailRow
                    label="Payment intent"
                    value={paymentIntent}
                    mono
                  />
                )}
                {payment?._id && (
                  <DetailRow
                    label="Payment reference"
                    value={String(payment._id)}
                    mono
                  />
                )}
              </dl>
            </section>

            <section className="rounded-xl border border-slate-200 p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <ReceiptText
                  className="size-4 text-teal-600"
                  aria-hidden="true"
                />
                Appointment details
              </h2>
              <dl className="mt-4 space-y-3">
                <DetailRow
                  label="Appointment status"
                  value={titleCase(appointmentStatus)}
                />
                <DetailRow
                  label="Appointment reference"
                  value={appointmentId || "—"}
                  mono
                />
                <DetailRow
                  label="Date"
                  value={appointmentDate ? formatDate(appointmentDate) : "—"}
                />
                <DetailRow label="Time" value={timeRange} />
                <DetailRow
                  label="Mode"
                  value={
                    appointment?.mode ? (
                      <span className="inline-flex items-center gap-1.5">
                        {isOnline ? (
                          <Video
                            className="size-3.5 text-sky-600"
                            aria-hidden="true"
                          />
                        ) : (
                          <MapPin
                            className="size-3.5 text-teal-600"
                            aria-hidden="true"
                          />
                        )}
                        {appointment.mode}
                      </span>
                    ) : (
                      "—"
                    )
                  }
                />
                <DetailRow
                  label="Doctor registration no."
                  value={doctorRegistrationNumber}
                  mono
                />
                <DetailRow
                  label="Stripe session status"
                  value={
                    verifyData?.stripeStatus
                      ? titleCase(verifyData.stripeStatus)
                      : verifyData?.verified
                        ? "Verified"
                        : "—"
                  }
                />
              </dl>
            </section>
          </div>

          <footer className="mt-8 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs leading-5 text-slate-500 sm:flex-row sm:items-start sm:justify-between">
            <p className="flex max-w-xl items-start gap-2">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-teal-600"
                aria-hidden="true"
              />
              This invoice confirms a successful payment processed securely via
              Stripe. Please keep it for your records.
            </p>
            <p className="shrink-0 font-medium text-slate-600">
              Thank you for choosing MediFlow.
            </p>
          </footer>
        </div>
      </article>

      <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
        <Link
          href="/appointments"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
        >
          <CalendarDays className="size-4" aria-hidden="true" />
          View my appointments
        </Link>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
        >
          Back to home
        </Link>
      </div>
    </>
  );
}
