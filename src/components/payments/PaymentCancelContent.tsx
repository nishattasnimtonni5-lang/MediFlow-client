"use client";

import { use, useEffect } from "react";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function singleValue(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

/**
 * Tells the backend to release the held appointment when the patient cancels
 * the Stripe checkout. This is a best-effort call — the checkout.session.expired
 * webhook handles the same cleanup if this page is not reached.
 */
export function PaymentCancelContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = use(searchParams);
  const appointmentId = singleValue(params, "appointment_id");

  useEffect(() => {
    if (!appointmentId) {
      return;
    }

    // Best-effort — tell the server to cancel the AwaitingPayment appointment
    // immediately rather than waiting for the Stripe session.expired webhook.
    void fetch(
      `/api/v1/payments/cancel-pending/${encodeURIComponent(appointmentId)}`,
      {
        method: "PATCH",
        credentials: "include",
      },
    ).catch(() => {
      // Silently swallow — the webhook will clean up anyway
    });
  }, [appointmentId]);

  // Renders nothing — this component is a side-effect only
  return null;
}
