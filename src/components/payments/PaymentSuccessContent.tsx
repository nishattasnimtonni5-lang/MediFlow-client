"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Loader2, ReceiptText } from "lucide-react";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

type VerificationState =
  | { status: "loading" }
  | { status: "polling"; appointmentId: string }
  | { status: "success"; appointmentId: string }
  | { status: "error"; message: string };

const POLL_INTERVAL_MS = 3_000;
const MAX_POLL_ELAPSED_MS = 60_000;

function singleValue(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

interface VerifyResponseData {
  appointmentId?: string;
  status?: string;
  stripeStatus?: string | null;
  paid?: boolean;
  verified?: boolean;
}

/**
 * Verifies the Stripe Checkout Session via the backend and shows the result.
 * We never trust the mere presence of this page as proof of payment — success
 * is shown only when the backend reports a verified+paid session or the
 * appointment is already Confirmed.  While the appointment is still
 * AwaitingPayment and not yet paid (webhook may not have arrived), the page
 * polls every 3 seconds for up to 60 seconds.
 */
export function PaymentSuccessContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = use(searchParams);
  const sessionId = singleValue(params, "session_id");
  const [state, setState] = useState<VerificationState>(() =>
    sessionId
      ? { status: "loading" }
      : { status: "error", message: "No payment session found in the URL." },
  );
  const requestRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const startedAt = useRef<number | null>(null);

  const clearTimer = () => {
    const timer = timerRef.current;
    if (timer !== null) {
      timerRef.current = null;
      clearTimeout(timer);
    }
  };

  const resetTiming = () => {
    startedAt.current = Date.now();
  };

  const schedulePoll = (appointmentId: string, elapsedMs: number) => {
    clearTimer();
    if (elapsedMs >= MAX_POLL_ELAPSED_MS) {
      setState({
        status: "error",
        message:
          "Payment is still being processed. Please check your appointments page to confirm the booking.",
      });
      return;
    }
    timerRef.current = setTimeout(() => {
      verifySession(sessionId, appointmentId);
    }, POLL_INTERVAL_MS);
  };

  const verifySession = (
    currentSessionId: string,
    appointmentId?: string,
  ) => {
    // Abort any in-flight fetch from a superseded request so only the latest
    // verification can update state (prevents duplicate/concurrent requests).
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    clearTimer();
    const requestId = ++requestRef.current;
    if (!startedAt.current) resetTiming();

    fetch(
      `/api/v1/payments/verify?session_id=${encodeURIComponent(currentSessionId)}`,
      { credentials: "include", signal: controller.signal },
    )
      .then(async (res) => {
        if (requestId !== requestRef.current) return;
        const data = (await res.json().catch(() => null)) as {
          success?: boolean;
          message?: string;
          data?: VerifyResponseData;
        } | null;

        const payment = data?.data;
        const apptId =
          payment?.appointmentId ?? appointmentId ?? "";
        const apptStatus = payment?.status;
        const stripeStatus = payment?.stripeStatus ?? null;
        const paid = Boolean(payment?.paid);
        const verified = Boolean(payment?.verified);

        // Success only when verified & paid, or appointment already Confirmed.
        // Never on appointmentId alone.
        if ((verified && paid) || apptStatus === "Confirmed") {
          setState({ status: "success", appointmentId: apptId });
          return;
        }

        // Cancelled — never show success.
        if (apptStatus === "Cancelled") {
          setState({
            status: "error",
            message:
              "This appointment was cancelled and payment was not completed.",
          });
          return;
        }

        // Still awaiting payment and not yet paid: the webhook may not have
        // arrived yet. Poll again until the timeout.
        if (apptStatus === "AwaitingPayment" && !paid) {
          schedulePoll(apptId, Date.now() - (startedAt.current ?? 0));
          return;
        }

        // Anything else (failed / unpaid) is not a success.
        setState({
          status: "error",
          message:
            data?.message ??
            "Payment was not completed. Your appointment was not booked.",
        });
      })
      .catch((err: unknown) => {
        if (!requestRef.current || requestId !== requestRef.current) return;
        if (err instanceof Error && err.name === "AbortError") return;
        // Network error while still within the polling window: retry.
        const elapsed = startedAt.current
          ? Date.now() - startedAt.current
          : 0;
        if (appointmentId && elapsed < MAX_POLL_ELAPSED_MS) {
          schedulePoll(appointmentId, elapsed);
          return;
        }
        setState({
          status: "error",
          message:
            "Could not reach the server. Check your appointments page to see if the booking was confirmed.",
        });
      });
  };

  useEffect(() => {
    clearTimer();
    startedAt.current = null;

    if (!sessionId) {
      return;
    }

    resetTiming();
    verifySession(sessionId);

    return () => {
      requestRef.current += 1;
      controllerRef.current?.abort();
      clearTimer();
    };
  }, [sessionId]);

  // Cleanup any pending poll / in-flight fetch on unmount.
  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      clearTimer();
    };
  }, []);

  if (state.status === "loading") {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-slate-600">
        <Loader2 className="size-6 animate-spin text-teal-600" aria-hidden="true" />
        <span className="text-sm font-medium">Verifying your payment…</span>
      </div>
    );
  }

  if (state.status === "polling") {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-slate-600">
        <Loader2 className="size-6 animate-spin text-teal-600" aria-hidden="true" />
        <span className="text-sm font-medium">
          Payment still processing — please wait…
        </span>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-xs">
        <CheckCircle2
          className="mx-auto size-14 text-emerald-500"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Booking confirmed!
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          Your payment was received and your consultation has been confirmed.
          You will find all details on your appointments page.
        </p>
        <p className="mt-3 text-xs font-mono text-slate-500">
          Appointment: {state.appointmentId}
        </p>
        {sessionId && (
          <Link
            href={`/appointments/payment/invoice?session_id=${encodeURIComponent(sessionId)}`}
            className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
          >
            <ReceiptText className="size-4" aria-hidden="true" />
            View invoice
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center shadow-xs">
      <CircleAlert
        className="mx-auto size-14 text-amber-500"
        aria-hidden="true"
      />
      <h1 className="mt-4 text-2xl font-bold text-slate-900">
        Payment verification pending
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-700">
        {state.message}
      </p>
    </div>
  );
}
