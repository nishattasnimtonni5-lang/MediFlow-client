"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock,
  FileText,
  Pill,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  X,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
} from "@/components/dashboard/dashboard-ui";
import { cn } from "@/lib/utils";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

interface Prescription {
  _id: string;
  appointment: string;
  doctor: string;
  doctorId: string;
  patient: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface ErrorState {
  status: number;
  message: string;
}

class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

function formatDateTime(value: string): string {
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

function formatShortDate(value: string): string {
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

function toErrorState(error: unknown): ErrorState {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) {
      return {
        status: 401,
        message:
          "Your session has expired. Please sign in again to view your prescriptions.",
      };
    }

    return { status: error.status, message: error.message };
  }

  if (error instanceof Error && error.message.trim()) {
    return { status: 0, message: error.message };
  }

  return {
    status: 0,
    message: "Something went wrong. Please try again.",
  };
}

function getErrorTitle(error: ErrorState): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Patient access required";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return "Unable to load prescriptions";
}

async function requestApi<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiRequestError(
      "Unable to reach the care server. Check your connection and try again.",
      0,
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | null;

  if (!response.ok || !payload?.success) {
    const message =
      typeof payload?.message === "string" && payload.message.trim().length > 0
        ? payload.message.trim()
        : "Something went wrong. Please try again.";

    throw new ApiRequestError(message, response.status);
  }

  return payload.data as T;
}

async function fetchPatientPrescriptions(): Promise<Prescription[]> {
  const data = await requestApi<Prescription[]>("/api/v1/prescriptions");
  return Array.isArray(data) ? data : [];
}

function InfoTile({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-teal-600"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-slate-800">
          {value}
        </dd>
      </div>
    </div>
  );
}

function ErrorPanel({
  title,
  error,
  onRetry,
}: {
  title: string;
  error: ErrorState;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
    >
      <div className="flex items-start gap-2">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="mt-0.5 break-words text-red-700">{error.message}</p>
          {(onRetry || error.status === 401) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              {onRetry && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRetry}
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Try again
                </Button>
              )}
              {error.status === 401 && (
                <Link
                  href="/signin"
                  className="text-xs font-semibold underline underline-offset-2"
                >
                  Go to sign in
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PrescriptionCard({
  prescription,
}: {
  prescription: Prescription;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Pill className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                {prescription.medicineName}
              </h3>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                Dosage: {prescription.dosage}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {prescription.createdAt
                ? `Prescribed ${formatDateTime(prescription.createdAt)}`
                : "Prescribed date unavailable"}
            </p>
          </div>
        </div>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <InfoTile
          icon={Clock}
          label="Frequency"
          value={prescription.frequency}
        />
        <InfoTile
          icon={CalendarDays}
          label="Duration"
          value={prescription.duration}
        />
        <InfoTile
          icon={Stethoscope}
          label="Doctor ID"
          value={prescription.doctorId || "Unavailable"}
        />
        <InfoTile
          icon={FileText}
          label="Appointment reference"
          value={
            <span className="break-all font-mono text-xs text-slate-700">
              {prescription.appointment}
            </span>
          }
        />
      </dl>

      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Instructions
        </p>
        <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-slate-700">
          {prescription.instructions}
        </p>
      </div>

      <p className="mt-3 break-all border-t border-slate-100 pt-3 text-xs text-slate-500">
        Prescription ID:{" "}
        <span className="font-mono text-slate-600">{prescription._id}</span>
      </p>
    </article>
  );
}

function PrescriptionsLoadingSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading prescriptions...</span>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="h-3 w-24 rounded bg-slate-200" />
                <div className="mt-3 h-7 w-12 rounded bg-slate-200" />
              </div>
              <div className="size-10 rounded-lg bg-slate-100" />
            </div>
            <div className="mt-3 h-3 w-36 max-w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <Card className="gap-0 shadow-xs">
        <CardHeader className="border-b">
          <div className="h-5 w-44 rounded bg-slate-200" />
          <div className="mt-1 h-3 w-64 max-w-full rounded bg-slate-100" />
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {[0, 1].map((row) => (
            <div
              key={row}
              className="animate-pulse rounded-xl border border-slate-100 p-4"
            >
              <div className="flex items-start gap-3">
                <div className="size-11 shrink-0 rounded-xl bg-slate-100" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-44 rounded bg-slate-200" />
                  <div className="h-3 w-56 max-w-full rounded bg-slate-100" />
                </div>
              </div>
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                {[0, 1, 2, 3].map((cell) => (
                  <div key={cell} className="space-y-1.5">
                    <div className="h-3 w-16 rounded bg-slate-100" />
                    <div className="h-4 w-28 rounded bg-slate-200" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function PrescriptionsEmptyState() {
  return (
    <Card className="gap-0 shadow-xs">
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
          <Pill className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-slate-900">
          No prescriptions yet
        </h2>
        <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">
          Prescriptions issued by your doctors will appear here with the
          medicine, dosage, and instructions.
        </p>
      </CardContent>
    </Card>
  );
}

export function PatientPrescriptions() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [listError, setListError] = useState<ErrorState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const loadPrescriptions = useCallback(async (showLoading = true) => {
    const requestId = ++requestIdRef.current;

    if (showLoading) {
      setIsLoading(true);
    }

    try {
      const data = await fetchPatientPrescriptions();

      if (requestId !== requestIdRef.current) {
        return false;
      }

      setPrescriptions(data);
      setListError(null);
      return true;
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return false;
      }

      if (showLoading) {
        setPrescriptions([]);
      }
      setListError(toErrorState(error));
      return false;
    } finally {
      if (requestId === requestIdRef.current) {
        setHasLoaded(true);
        if (showLoading) {
          setIsLoading(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    fetchPatientPrescriptions()
      .then((data) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setPrescriptions(data);
        setListError(null);
        setHasLoaded(true);
      })
      .catch((error: unknown) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setPrescriptions([]);
        setListError(toErrorState(error));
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
  }, []);

  useEffect(() => {
    if (!successMessage) {
      return;
    }

    const timer = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const medicineCount = useMemo(
    () =>
      new Set(
        prescriptions.map((prescription) =>
          prescription.medicineName.trim().toLowerCase(),
        ),
      ).size,
    [prescriptions],
  );

  const doctorCount = useMemo(
    () =>
      new Set(
        prescriptions
          .map((prescription) => prescription.doctorId.trim())
          .filter(Boolean),
      ).size,
    [prescriptions],
  );

  const latestPrescription = prescriptions[0];

  async function handleRefresh() {
    if (isLoading) {
      return;
    }

    setSuccessMessage(null);
    setListError(null);

    const ok = await loadPrescriptions();

    if (ok) {
      setSuccessMessage("Prescription history refreshed.");
    }
  }

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Care"
        title="My Prescriptions"
        description="Review the prescriptions issued to you by your doctors, including medicines, dosages, and instructions."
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

      {successMessage && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">{successMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="rounded-md p-1 transition-colors hover:bg-emerald-100"
            aria-label="Dismiss message"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {hasLoaded && listError ? (
        <ErrorPanel
          title={getErrorTitle(listError)}
          error={listError}
          onRetry={handleRefresh}
        />
      ) : !hasLoaded || (isLoading && prescriptions.length === 0) ? (
        <PrescriptionsLoadingSkeleton />
      ) : (
        <>
          <section
            aria-label="Prescription summary"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Total prescriptions"
              value={prescriptions.length}
              detail="Prescriptions issued to you"
              icon={Pill}
            />
            <MetricCard
              label="Distinct medicines"
              value={medicineCount}
              detail="Unique medicines prescribed"
              icon={FileText}
            />
            <MetricCard
              label="Prescribing doctors"
              value={doctorCount}
              detail="Doctors who issued your prescriptions"
              icon={Stethoscope}
            />
            <MetricCard
              label="Latest prescription"
              value={
                latestPrescription?.createdAt
                  ? formatShortDate(latestPrescription.createdAt)
                  : "—"
              }
              detail="Most recently issued prescription"
              icon={CalendarDays}
            />
          </section>

          <div className="mt-6 space-y-6">
            {prescriptions.length === 0 ? (
              <PrescriptionsEmptyState />
            ) : (
              <Card className="gap-0 shadow-xs">
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText
                      className="size-4 text-teal-600"
                      aria-hidden="true"
                    />
                    Prescription history
                  </CardTitle>
                  <CardDescription>
                    {prescriptions.length === 1
                      ? "1 prescription is linked to your patient account."
                      : `${prescriptions.length} prescriptions are linked to your patient account.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {prescriptions.map((prescription) => (
                    <PrescriptionCard
                      key={prescription._id}
                      prescription={prescription}
                    />
                  ))}
                </CardContent>
              </Card>
            )}

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xs">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-teal-600"
                aria-hidden="true"
              />
              <p className="leading-6">
                Your prescription history is scoped to the patient account
                verified from your session. Prescriptions belonging to other
                patients are never requested or displayed.
              </p>
            </div>
          </div>
        </>
      )}
    </DashboardPage>
  );
}
