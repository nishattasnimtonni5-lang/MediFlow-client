"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  CalendarDays,
  DollarSign,
  RefreshCw,
  ReceiptText,
  Stethoscope,
  UsersRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  AdminListSkeleton,
  ErrorPanel,
  formatFee,
} from "@/components/admin/admin-ui";
import {
  BackendStatusBanner,
  DashboardPage,
  MetricCard,
  PageHeading,
  QuickLink,
} from "@/components/dashboard/dashboard-ui";
import {
  fetchAdminAnalytics,
  getListErrorTitle,
  toErrorState,
  type AdminAnalyticsResponse,
  type ErrorState,
} from "@/lib/admin-api";
import { cn } from "@/lib/utils";

export function AdminOverview() {
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);
  const requestIdRef = useRef(0);

  const loadAnalytics = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      const data = await fetchAdminAnalytics();

      if (requestId !== requestIdRef.current) {
        return;
      }

      setAnalytics(data);
      setError(null);
      setHasLoaded(true);
    } catch (caughtError) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setAnalytics(null);
      setError(
        toErrorState(
          caughtError,
          "Your session has expired. Please sign in again to view platform metrics.",
        ),
      );
      setHasLoaded(true);
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    fetchAdminAnalytics()
      .then((data) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setAnalytics(data);
        setError(null);
        setHasLoaded(true);
      })
      .catch((caughtError: unknown) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setAnalytics(null);
        setError(
          toErrorState(
            caughtError,
            "Your session has expired. Please sign in again to view platform metrics.",
          ),
        );
        setHasLoaded(true);
      })
      .finally(() => {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
        }
      });

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadAnalytics]);

  function handleRefresh() {
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);
    void loadAnalytics();
  }

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Administration overview"
        title="Admin Dashboard"
        description="Monitor platform activity, manage accounts and verification, and audit transactions across MediFlow."
        actions={
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw
              className={cn("size-4", isLoading && "animate-spin")}
              aria-hidden="true"
            />
            {isLoading
              ? hasLoaded
                ? "Refreshing..."
                : "Loading..."
              : "Refresh"}
          </Button>
        }
      />

      <BackendStatusBanner
        title="Transaction audit API is not available yet"
        description="Management and analytics endpoints for doctors, patients, appointments, and aggregate reporting are available. Payment and transaction audit endpoints are not, so payment records remain unavailable rather than showing fabricated data."
      />

      {!hasLoaded ? (
        <div className="mt-6">
          <AdminListSkeleton label="Loading platform metrics..." rows={0} />
        </div>
      ) : error || !analytics ? (
        <div className="mt-6">
          <ErrorPanel
            title={getListErrorTitle(
              error ?? {
                status: 500,
                message: "The server returned an invalid analytics response.",
              },
              "Unable to load platform metrics",
            )}
            error={
              error ?? {
                status: 500,
                message: "The server returned an invalid analytics response.",
              }
            }
            onRetry={handleRefresh}
          />
        </div>
      ) : (
        <>
          <section
            aria-label="Platform statistics"
            className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Registered patients"
              value={analytics.patients.totalRegistered}
              detail="Patient accounts registered on the platform"
              icon={UsersRound}
            />
            <MetricCard
              label="Registered doctors"
              value={analytics.doctors.totalRegistered}
              detail={`${analytics.doctors.verified} verified · ${analytics.doctors.suspended} suspended`}
              icon={Stethoscope}
            />
            <MetricCard
              label="Total appointments"
              value={analytics.appointments.total}
              detail="Recorded across all appointment statuses"
              icon={CalendarDays}
            />
            <MetricCard
              label="Potential consultation-fee revenue"
              value={formatFee(analytics.appointments.potentialRevenue.amount)}
              detail="Potential fees only — not actual collected revenue"
              icon={DollarSign}
            />
          </section>

          <section
            aria-label="Potential consultation-fee revenue disclosure"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950"
          >
            <h2 className="text-sm font-semibold">
              Potential consultation-fee revenue — NOT actual collected revenue
            </h2>
            <p className="mt-1 text-sm leading-6 text-amber-900/80">
              {analytics.appointments.potentialRevenue.label.trim() ||
                "This figure is a potential consultation-fee estimate only."}{" "}
              It does not represent collected payments or transaction data.
            </p>
          </section>
        </>
      )}

      <section aria-label="Management sections" className="mt-8">
        <h2 className="text-base font-semibold text-slate-950">
          Management workspace
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Each management workflow has its own dedicated section in the admin
          sidebar.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <QuickLink
            href="/dashboard/admin/doctors"
            title="Doctor Management"
            description="Review doctor accounts, listings, and account status controls."
            icon={Stethoscope}
            status="available"
          />
          <QuickLink
            href="/dashboard/admin/patients"
            title="Patient Management"
            description="Review registered patient accounts and account status."
            icon={UsersRound}
            status="available"
          />
          <QuickLink
            href="/dashboard/admin/appointments"
            title="Appointments"
            description="Inspect appointments across doctors and patients."
            icon={CalendarDays}
            status="available"
          />
          <QuickLink
            href="/dashboard/admin/verification"
            title="Doctor Verification"
            description="Review doctor applications, licenses, and certification badges."
            icon={BadgeCheck}
            status="available"
          />
          <QuickLink
            href="/dashboard/admin/transactions"
            title="Transaction Audit"
            description="Audit payment records across supported payment providers."
            icon={ReceiptText}
            status="pending"
          />
          <QuickLink
            href="/dashboard/admin/analytics"
            title="Analytics"
            description="Review platform totals, appointment activity, and specialty trends."
            icon={BarChart3}
            status="available"
          />
        </div>
      </section>
    </DashboardPage>
  );
}
