import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import {
  SessionAccess,
  SessionAccessLoading,
} from "@/components/auth/session-access";
import { InvoiceContent } from "@/components/payments/InvoiceContent";

export const metadata: Metadata = {
  title: "Payment Invoice | MediFlow",
  description:
    "View your MediFlow consultation invoice with verified payment details and successful payment confirmation.",
};

function LoadingState() {
  return (
    <div className="flex min-h-96 items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-slate-600 shadow-xs">
      <Loader2 className="size-6 animate-spin text-teal-600" aria-hidden="true" />
      <span className="ml-3 text-sm font-medium">Loading your invoice…</span>
    </div>
  );
}

export default function PaymentInvoicePage(
  props: PageProps<"/appointments/payment/invoice">,
) {
  return (
    <Suspense fallback={<SessionAccessLoading />}>
      <SessionAccess role="patient">
        <div className="min-h-full bg-slate-50 px-4 py-10 text-slate-900 print:bg-white print:px-0 print:py-0">
          <div className="mx-auto w-full max-w-4xl">
            <Suspense fallback={<LoadingState />}>
              <InvoiceContent searchParams={props.searchParams} />
            </Suspense>
          </div>
        </div>
      </SessionAccess>
    </Suspense>
  );
}
