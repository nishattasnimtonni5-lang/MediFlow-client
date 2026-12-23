import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import {
  SessionAccess,
  SessionAccessLoading,
} from "@/components/auth/session-access";
import { PaymentCancelContent } from "@/components/payments/PaymentCancelContent";

export const metadata: Metadata = {
  title: "Payment Cancelled | MediFlow",
  description: "Your Stripe checkout was cancelled. Your appointment slot has been released.",
};

export default function PaymentCancelPage(
  props: PageProps<"/appointments/payment/cancel">,
) {
  return (
    <Suspense fallback={<SessionAccessLoading />}>
      <SessionAccess role="patient">
        <div className="flex flex-col items-center bg-white px-4 py-20 text-slate-900">
          <div className="w-full max-w-md">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-xs">
              <CircleAlert
                className="mx-auto size-14 text-amber-400"
                aria-hidden="true"
              />
              <h1 className="mt-4 text-2xl font-bold text-slate-900">
                Payment not completed
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                You cancelled the checkout. No charge was made and the
                appointment slot has been released so other patients can book it.
              </p>
            </div>

            <Suspense>
              <PaymentCancelContent searchParams={props.searchParams} />
            </Suspense>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/specialists"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              >
                Find a specialist
              </Link>
              <Link
                href="/appointments"
                className="inline-flex h-11 items-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                My appointments
              </Link>
            </div>
          </div>
        </div>
      </SessionAccess>
    </Suspense>
  );
}
