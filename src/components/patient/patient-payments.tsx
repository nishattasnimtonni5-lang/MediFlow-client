import { CreditCard, FileDown, LockKeyhole } from "lucide-react";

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

const PAYMENT_REQUIREMENTS = [
  "Patient-scoped transaction history derived from the authenticated session",
  "Transaction ID, appointment reference, amount, payment method, and date",
  "Payment status for each transaction",
  "Verified receipt download for patient-owned paid transactions",
] as const;

export function PatientPayments() {
  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Billing"
        title="Payment History"
        description="Review your consultation payments and download receipts backed by verified transaction data."
      />

      <FeatureUnavailablePanel
        title="Transactions and receipts APIs not available"
        description="The MediFlow backend currently has no transaction model or patient-scoped payment endpoints. No payment records or receipts are fabricated."
        requirements={PAYMENT_REQUIREMENTS}
        note="Transactions and receipts must be returned only for the authenticated patient session. Another patient's payment information must never be exposed."
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="gap-0 shadow-xs">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="size-4 text-teal-600" aria-hidden="true" />
              Transaction history
            </CardTitle>
            <CardDescription>
              Payment records linked to your appointments.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <ApiPendingState message="Transaction history will appear here once the patient transactions API is available." />
          </CardContent>
        </Card>

        <Card className="gap-0 shadow-xs">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileDown className="size-4 text-teal-600" aria-hidden="true" />
              Receipts
            </CardTitle>
            <CardDescription>
              Downloads generated from verified transaction records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <ApiPendingState message="Receipt viewing and download controls will appear once a verified receipt API is available." />
            <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-xs leading-5 text-slate-500">
              <LockKeyhole
                className="mt-0.5 size-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span>
                Receipts must be generated from verified, patient-owned
                transaction data on the backend. Locally fabricated receipt data
                is not offered.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardPage>
  );
}
