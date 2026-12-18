import { Filter, ReceiptText, ShieldCheck } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ApiPendingState,
  DashboardPage,
  FeatureUnavailablePanel,
  PageHeading,
} from "@/components/dashboard/dashboard-ui";

const TRANSACTION_AUDIT_REQUIREMENTS = [
  "All platform payment records from a backend-authorized audit endpoint",
  "Transaction ID, appointment reference, patient/doctor reference, amount, method, date, and status",
  "Filters by status, payment method, provider, and date range",
  "Read-only transaction detail inspection",
  "Unified read view for existing SSLCommerz and Stripe transaction records",
] as const;

export function AdminTransactions() {
  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Finance"
        title="Transaction Audit"
        description="Inspect platform payment records and filter transaction history across supported providers."
      />

      <FeatureUnavailablePanel
        title="Transaction audit API not available"
        description="The backend currently has no transaction model or administrator payment audit endpoints. No payment records are fabricated, and no Stripe integration or configuration has been added."
        requirements={TRANSACTION_AUDIT_REQUIREMENTS}
        note="Existing SSLCommerz or Stripe transaction records can be surfaced here once the backend exposes a secure read-only audit API. Raw provider secrets and sensitive payment credentials must never be returned to the browser."
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="gap-0 shadow-xs">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-base">
              <ReceiptText className="size-4 text-teal-600" aria-hidden="true" />
              All transactions
            </CardTitle>
            <CardDescription>
              Filterable read-only view of platform payment activity.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ApiPendingState message="Transaction records will appear here once the administrator transaction audit API is available." />
          </CardContent>
        </Card>

        <Card className="gap-0 shadow-xs">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-base">
              <Filter className="size-4 text-teal-600" aria-hidden="true" />
              Audit filters
            </CardTitle>
            <CardDescription>
              Status, method, provider, and date-range filters.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <ApiPendingState message="Transaction filters will appear here once live audit data is available." />
            <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs leading-5 text-slate-500">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span>
                Transaction access must be restricted to authenticated
                administrators by the backend.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardPage>
  );
}
