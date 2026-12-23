"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CircleAlert,
  CreditCard,
  FileDown,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DashboardPage,
  PageHeading,
} from "@/components/dashboard/dashboard-ui";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// API types — mirrors backend IPayment
// ---------------------------------------------------------------------------

type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

interface PaymentRecord {
  _id: string;
  appointment: string;
  stripeSessionId: string;
  amountTotal: number;   // cents / smallest unit
  currency: string;
  status: PaymentStatus;
  paidAt?: string;
  failedAt?: string;
  createdAt?: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function fetchPayments(): Promise<PaymentRecord[]> {
  let response: Response;
  try {
    response = await fetch("/api/v1/payments/my", {
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError("Cannot reach the payments server. Check your connection.", 0);
  }
  const payload = (await response.json().catch(() => null)) as ApiEnvelope<PaymentRecord[]> | null;
  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.message ?? "Failed to load payment history.",
      response.status,
    );
  }
  if (Array.isArray(payload.data)) {
    return payload.data;
  }

  if (
    payload.data &&
    typeof payload.data === "object" &&
    "payments" in payload.data &&
    Array.isArray((payload.data as { payments?: unknown }).payments)
  ) {
    return (payload.data as { payments: PaymentRecord[] }).payments;
  }

  return [];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatAmount(cents: number, currency: string): string {
  const major = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
  }).format(major);
}

function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

const STATUS_STYLES: Record<PaymentStatus, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  failed: "bg-red-50 text-red-700 ring-red-200",
  refunded: "bg-slate-100 text-slate-600 ring-slate-200",
};

const STATUS_ICONS: Record<PaymentStatus, typeof CheckCircle2> = {
  paid: CheckCircle2,
  pending: Loader2,
  failed: XCircle,
  refunded: RefreshCw,
};

function StatusBadge({ status }: { status: PaymentStatus }) {
  const Icon = STATUS_ICONS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        STATUS_STYLES[status],
      )}
    >
      <Icon className={cn("size-3.5", status === "pending" && "animate-spin")} aria-hidden="true" />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function PaymentRow({ payment }: { payment: PaymentRecord }) {
  const dateLabel = payment.paidAt
    ? formatDate(payment.paidAt)
    : formatDate(payment.createdAt);

  const canDownload = payment.status === "paid";

  return (
    <tr className="border-b border-slate-100 last:border-0">
      <td className="py-3 pr-4 text-xs text-slate-500">
        {formatDate(payment.createdAt)}
      </td>
      <td className="py-3 pr-4 text-xs font-mono text-slate-600 max-w-[120px] truncate">
        {payment._id.slice(-8).toUpperCase()}
      </td>
      <td className="py-3 pr-4 text-sm font-semibold text-slate-900">
        {formatAmount(payment.amountTotal, payment.currency)}
      </td>
      <td className="py-3 pr-4">
        <StatusBadge status={payment.status} />
      </td>
      <td className="py-3 text-xs text-slate-500">
        {dateLabel}
      </td>
      <td className="py-3 pl-4 text-right">
        {canDownload ? (
          <Link
            href={`/appointments/payment/invoice?payment_id=${payment._id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100"
          >
            <FileDown className="size-3.5" aria-hidden="true" />
            Invoice
          </Link>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )}
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function PatientPayments() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const load = useCallback(() => {
    const requestId = ++requestRef.current;
    setIsLoading(true);
    setError(null);

    fetchPayments()
      .then((data) => {
        if (requestId !== requestRef.current) return;
        setPayments(data);
      })
      .catch((err: unknown) => {
        if (requestId !== requestRef.current) return;
        setError(err instanceof Error ? err.message : "Failed to load payments.");
      })
      .finally(() => {
        if (requestId === requestRef.current) setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
    return () => { requestRef.current += 1; };
  }, [load]);

  const paidTotal = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amountTotal, 0);

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Billing"
        title="Payment History"
        description="Review your consultation payments and download receipts."
        actions={
          <button
            type="button"
            onClick={load}
            disabled={isLoading}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={cn("size-4", isLoading && "animate-spin")} aria-hidden="true" />
            Refresh
          </button>
        }
      />

      {/* Summary card */}
      {payments.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Total paid</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {formatAmount(paidTotal, payments[0]?.currency ?? "usd")}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Total transactions</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{payments.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Completed payments</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {payments.filter((p) => p.status === "paid").length}
            </p>
          </div>
        </div>
      )}

      <Card className="gap-0 shadow-xs">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="size-4 text-teal-600" aria-hidden="true" />
            Transaction history
          </CardTitle>
          <CardDescription>All payments linked to your consultations.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <Loader2 className="size-5 animate-spin text-teal-600" aria-hidden="true" />
              Loading payment records…
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <CircleAlert className="size-8 text-red-400" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-800">Could not load payments</p>
              <p className="max-w-sm text-xs text-slate-500">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-1 inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : payments.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <CreditCard className="size-10 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700">No payment records yet</p>
              <p className="max-w-sm text-xs text-slate-500">
                Your consultation payments will appear here after you complete a booking.
              </p>
              <Link
                href="/specialists"
                className="mt-2 inline-flex h-9 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              >
                Find a specialist
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70">
                    <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Date</th>
                    <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Ref</th>
                    <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Amount</th>
                    <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Status</th>
                    <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Paid on</th>
                    <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">Receipt</th>
                  </tr>
                </thead>
                <tbody className="px-4">
                  {payments.map((payment) => (
                    <tr key={payment._id} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-3 text-xs text-slate-500">{formatDate(payment.createdAt)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{payment._id.slice(-8).toUpperCase()}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                        {formatAmount(payment.amountTotal, payment.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={payment.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {payment.paidAt ? formatDate(payment.paidAt) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {payment.status === "paid" ? (
                          <Link
                            href={`/appointments/payment/invoice?payment_id=${payment._id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100"
                          >
                            <FileDown className="size-3.5" aria-hidden="true" />
                            Invoice
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardPage>
  );
}
