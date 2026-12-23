import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck2, Loader2 } from "lucide-react";
import {
  SessionAccess,
  SessionAccessLoading,
} from "@/components/auth/session-access";
import { PaymentSuccessContent } from "@/components/payments/PaymentSuccessContent";

export const metadata: Metadata = {
  title: "Payment Confirmed | MediFlow",
  description: "Your appointment payment was confirmed by Stripe.",
};

function LoadingState() {
  return (
    <div className="flex min-h-96 items-center justify-center">
      <Loader2 className="size-8 animate-spin text-teal-600" aria-hidden="true" />
      <span className="sr-only">Verifying payment…</span>
    </div>
  );
}

export default function PaymentSuccessPage(
  props: PageProps<"/appointments/payment/success">,
) {
  return (
    <Suspense fallback={<SessionAccessLoading />}>
      <SessionAccess role="patient">
        <div className="flex flex-col items-center bg-white px-4 py-20 text-slate-900">
          <div className="w-full max-w-md">
            <Suspense fallback={<LoadingState />}>
              <PaymentSuccessContent searchParams={props.searchParams} />
            </Suspense>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/appointments"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              >
                <CalendarCheck2 className="size-4" aria-hidden="true" />
                View my appointments
              </Link>
              <Link
                href="/"
                className="inline-flex h-11 items-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </SessionAccess>
    </Suspense>
  );
}
