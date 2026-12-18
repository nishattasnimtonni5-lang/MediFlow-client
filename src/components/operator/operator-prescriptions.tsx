"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock,
  ClipboardList,
  FileText,
  Loader2,
  Pill,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserRound,
  UsersRound,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
  StatusBadge,
} from "@/components/dashboard/dashboard-ui";
import { cn } from "@/lib/utils";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const TEXT_FIELDS = [
  "medicineName",
  "dosage",
  "frequency",
  "duration",
  "instructions",
] as const;

type TextField = (typeof TEXT_FIELDS)[number];

const TEXT_LIMITS: Record<TextField, number> = {
  medicineName: 200,
  dosage: 100,
  frequency: 100,
  duration: 100,
  instructions: 1000,
};

interface QueuePatient {
  _id: string;
  name: string;
}

interface QueueAppointment {
  _id: string;
  patient: QueuePatient | null;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  attendance?: string;
}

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

interface PrescriptionForm {
  appointmentId: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

type FormField = keyof PrescriptionForm;
type FormErrors = Partial<Record<FormField, string>>;

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface ErrorState {
  status: number;
  message: string;
}

const INITIAL_FORM: PrescriptionForm = {
  appointmentId: "",
  medicineName: "",
  dosage: "",
  frequency: "",
  duration: "",
  instructions: "",
};

class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

function formatDate(value: string): string {
  if (!DATE_PATTERN.test(value)) {
    return value;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[month - 1]} ${day}, ${year}`;
}

function formatTime(value: string): string {
  if (!TIME_PATTERN.test(value)) {
    return value;
  }

  const [hour, minute] = value.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;

  return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return parts[0]?.slice(0, 2).toUpperCase() ?? "PT";
}

function toErrorState(error: unknown): ErrorState {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) {
      return {
        status: 401,
        message:
          "Your session has expired. Please sign in again to manage prescriptions.",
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

function getQueueErrorTitle(error: ErrorState): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Doctor access required";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return "Unable to load your appointments";
}

function getHistoryErrorTitle(error: ErrorState): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Doctor access required";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return "Unable to load prescription history";
}

function getSubmitErrorTitle(error: ErrorState): string {
  if (error.status === 400) {
    return "Invalid prescription";
  }

  if (error.status === 404) {
    return "Appointment not found";
  }

  if (error.status === 409) {
    return "Prescription already exists";
  }

  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Access denied";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return "Unable to create prescription";
}

function validatePrescriptionForm(
  form: PrescriptionForm,
  appointmentIds: Set<string>,
): FormErrors {
  const errors: FormErrors = {};

  if (!form.appointmentId) {
    errors.appointmentId = "Select an appointment from your queue.";
  } else if (!appointmentIds.has(form.appointmentId)) {
    errors.appointmentId =
      "Select a valid appointment assigned to your doctor account.";
  }

  for (const field of TEXT_FIELDS) {
    const value = form[field].trim();

    if (!value) {
      errors[field] = "This field is required.";
    } else if (value.length > TEXT_LIMITS[field]) {
      errors[field] = `Use ${TEXT_LIMITS[field]} characters or fewer.`;
    }
  }

  return errors;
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

async function fetchDoctorQueue(): Promise<QueueAppointment[]> {
  const data = await requestApi<QueueAppointment[]>("/api/v1/doctor/queue");
  return Array.isArray(data) ? data : [];
}

async function fetchDoctorPrescriptions(): Promise<Prescription[]> {
  const data = await requestApi<Prescription[]>(
    "/api/v1/doctor/prescriptions",
  );
  return Array.isArray(data) ? data : [];
}

async function createPrescription(
  form: PrescriptionForm,
): Promise<Prescription> {
  const data = await requestApi<Prescription>(
    "/api/v1/doctor/prescriptions",
    {
      method: "POST",
      body: JSON.stringify({
        appointmentId: form.appointmentId,
        medicineName: form.medicineName.trim(),
        dosage: form.dosage.trim(),
        frequency: form.frequency.trim(),
        duration: form.duration.trim(),
        instructions: form.instructions.trim(),
      }),
    },
  );

  if (!data || typeof data !== "object" || typeof data._id !== "string") {
    throw new ApiRequestError(
      "The server returned an invalid prescription response.",
      500,
    );
  }

  return data;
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
  retryLabel = "Try again",
  onDismiss,
  compact = false,
}: {
  title: string;
  error: ErrorState;
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
  compact?: boolean;
}) {
  const isWarning =
    error.status === 409 || error.status === 400 || error.status === 404;

  return (
    <div
      role="alert"
      className={cn(
        "rounded-lg border p-4 text-sm",
        isWarning
          ? "border-amber-200 bg-amber-50 text-amber-950"
          : "border-red-200 bg-red-50 text-red-800",
        compact && "p-3",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="font-semibold">{title}</p>
            <p
              className={cn(
                "mt-0.5 break-words",
                isWarning ? "text-amber-900" : "text-red-700",
              )}
            >
              {error.message}
            </p>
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
                    {retryLabel}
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
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className={cn(
              "rounded-md p-1 transition-colors",
              isWarning ? "hover:bg-amber-100" : "hover:bg-red-100",
            )}
            aria-label="Dismiss error"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

function FormFieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-xs font-medium text-red-600">{message}</p>;
}

function PrescriptionCard({
  prescription,
  appointment,
}: {
  prescription: Prescription;
  appointment: QueueAppointment | undefined;
}) {
  const patientName =
    appointment?.patient?.name?.trim() || "Patient record unavailable";
  const appointmentLabel = appointment
    ? `${formatDate(appointment.date)} · ${formatTime(appointment.startTime)}`
    : "Appointment details unavailable";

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
              {appointment && <StatusBadge status={appointment.status} />}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {prescription.createdAt
                ? `Prescribed ${formatDateTime(prescription.createdAt)}`
                : "Prescribed date unavailable"}
            </p>
          </div>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500">
          <span className="text-sm font-semibold">
            {appointment?.patient?.name?.trim()
              ? getInitials(appointment.patient.name)
              : "PT"}
          </span>
        </span>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <InfoTile
          icon={UserRound}
          label="Patient"
          value={patientName}
        />
        <InfoTile
          icon={CalendarDays}
          label="Appointment"
          value={appointmentLabel}
        />
        <InfoTile
          icon={Clock}
          label="Frequency"
          value={prescription.frequency}
        />
        <InfoTile
          icon={Clock}
          label="Duration"
          value={prescription.duration}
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

function HistorySkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading prescription history...</span>
      {[0, 1].map((item) => (
        <div
          key={item}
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
    </div>
  );
}

function PageLoadingSkeleton() {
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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-64 max-w-full rounded bg-slate-100" />
          <div className="mt-5 space-y-4">
            <div className="h-8 w-full rounded-lg bg-slate-100" />
            <div className="grid gap-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="space-y-1.5">
                  <div className="h-3 w-20 rounded bg-slate-100" />
                  <div className="h-8 w-full rounded-lg bg-slate-100" />
                </div>
              ))}
            </div>
            <div className="h-24 w-full rounded-lg bg-slate-100" />
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="h-5 w-44 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-64 max-w-full rounded bg-slate-100" />
          <div className="mt-5">
            <HistorySkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}

function HistoryEmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200">
        <Pill className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-3 text-base font-semibold text-slate-900">
        No prescriptions issued yet
      </h2>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
        Prescriptions you create for patients in your queue will appear here
        with their medicine, dosage, and instructions.
      </p>
    </div>
  );
}

export function OperatorPrescriptions() {
  const [queue, setQueue] = useState<QueueAppointment[]>([]);
  const [isLoadingQueue, setIsLoadingQueue] = useState(true);
  const [hasLoadedQueue, setHasLoadedQueue] = useState(false);
  const [queueError, setQueueError] = useState<ErrorState | null>(null);

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [hasLoadedHistory, setHasLoadedHistory] = useState(false);
  const [historyError, setHistoryError] = useState<ErrorState | null>(null);

  const [form, setForm] = useState<PrescriptionForm>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ErrorState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const queueRequestIdRef = useRef(0);
  const historyRequestIdRef = useRef(0);

  const loadQueue = useCallback(async (showLoading = true) => {
    const requestId = ++queueRequestIdRef.current;

    if (showLoading) {
      setIsLoadingQueue(true);
    }

    try {
      const data = await fetchDoctorQueue();

      if (requestId !== queueRequestIdRef.current) {
        return false;
      }

      setQueue(data);
      setQueueError(null);
      return true;
    } catch (error) {
      if (requestId !== queueRequestIdRef.current) {
        return false;
      }

      if (showLoading) {
        setQueue([]);
      }
      setQueueError(toErrorState(error));
      return false;
    } finally {
      if (requestId === queueRequestIdRef.current) {
        setHasLoadedQueue(true);
        if (showLoading) {
          setIsLoadingQueue(false);
        }
      }
    }
  }, []);

  const loadPrescriptions = useCallback(async (showLoading = true) => {
    const requestId = ++historyRequestIdRef.current;

    if (showLoading) {
      setIsLoadingHistory(true);
    }

    try {
      const data = await fetchDoctorPrescriptions();

      if (requestId !== historyRequestIdRef.current) {
        return false;
      }

      setPrescriptions(data);
      setHistoryError(null);
      return true;
    } catch (error) {
      if (requestId !== historyRequestIdRef.current) {
        return false;
      }

      if (showLoading) {
        setPrescriptions([]);
      }
      setHistoryError(toErrorState(error));
      return false;
    } finally {
      if (requestId === historyRequestIdRef.current) {
        setHasLoadedHistory(true);
        if (showLoading) {
          setIsLoadingHistory(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    const queueRequestId = ++queueRequestIdRef.current;

    fetchDoctorQueue()
      .then((data) => {
        if (queueRequestId !== queueRequestIdRef.current) {
          return;
        }

        setQueue(data);
        setQueueError(null);
        setHasLoadedQueue(true);
      })
      .catch((error: unknown) => {
        if (queueRequestId !== queueRequestIdRef.current) {
          return;
        }

        setQueue([]);
        setQueueError(toErrorState(error));
        setHasLoadedQueue(true);
      })
      .finally(() => {
        if (queueRequestId === queueRequestIdRef.current) {
          setIsLoadingQueue(false);
        }
      });

    const historyRequestId = ++historyRequestIdRef.current;

    fetchDoctorPrescriptions()
      .then((data) => {
        if (historyRequestId !== historyRequestIdRef.current) {
          return;
        }

        setPrescriptions(data);
        setHistoryError(null);
        setHasLoadedHistory(true);
      })
      .catch((error: unknown) => {
        if (historyRequestId !== historyRequestIdRef.current) {
          return;
        }

        setPrescriptions([]);
        setHistoryError(toErrorState(error));
        setHasLoadedHistory(true);
      })
      .finally(() => {
        if (historyRequestId === historyRequestIdRef.current) {
          setIsLoadingHistory(false);
        }
      });

    return () => {
      queueRequestIdRef.current += 1;
      historyRequestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!successMessage) {
      return;
    }

    const timer = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const appointmentOptions = useMemo(
    () =>
      [...queue].sort((a, b) =>
        `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`),
      ),
    [queue],
  );

  const appointmentById = useMemo(() => {
    const map = new Map<string, QueueAppointment>();
    for (const appointment of queue) {
      map.set(appointment._id, appointment);
    }
    return map;
  }, [queue]);

  const appointmentIds = useMemo(
    () => new Set(queue.map((appointment) => appointment._id)),
    [queue],
  );

  const patientCount = useMemo(
    () =>
      new Set(
        prescriptions
          .map((prescription) => prescription.patient)
          .filter(Boolean),
      ).size,
    [prescriptions],
  );

  const medicineCount = useMemo(
    () =>
      new Set(
        prescriptions.map((prescription) =>
          prescription.medicineName.trim().toLowerCase(),
        ),
      ).size,
    [prescriptions],
  );

  const latestPrescription = prescriptions[0];

  function handleFieldChange(field: FormField, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function clearFeedback() {
    setSuccessMessage(null);
    setSubmitError(null);
  }

  async function handleRefresh() {
    if (isLoadingQueue || isLoadingHistory || isSubmitting) {
      return;
    }

    clearFeedback();
    setQueueError(null);
    setHistoryError(null);

    const [queueOk, historyOk] = await Promise.all([
      loadQueue(),
      loadPrescriptions(),
    ]);

    if (queueOk && historyOk) {
      setSuccessMessage("Prescription workspace refreshed.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const errors = validatePrescriptionForm(form, appointmentIds);
    setFormErrors(errors);
    setSubmitError(null);
    setSuccessMessage(null);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const created = await createPrescription(form);

      setSuccessMessage(
        `Prescription for ${created.medicineName} created successfully.`,
      );
      setForm({ ...INITIAL_FORM, appointmentId: form.appointmentId });
      setFormErrors({});

      await loadPrescriptions(false);
    } catch (error) {
      const errorState = toErrorState(error);
      setSubmitError(errorState);

      if (
        error instanceof ApiRequestError &&
        (error.status === 404 || error.status === 409)
      ) {
        await Promise.allSettled([
          loadQueue(false),
          loadPrescriptions(false),
        ]);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const isRefreshing = isLoadingQueue || isLoadingHistory;
  const formDisabled =
    isSubmitting || isLoadingQueue || Boolean(queueError) || queue.length === 0;

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Clinical tools"
        title="Prescriptions"
        description="Issue prescriptions for patients in your queue and review the medications you have prescribed."
        actions={
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleRefresh}
            disabled={isRefreshing || isSubmitting}
          >
            <RefreshCw
              className={cn("size-4", isRefreshing && "animate-spin")}
              aria-hidden="true"
            />
            {isRefreshing
              ? hasLoadedQueue && hasLoadedHistory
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

      {!hasLoadedHistory && !hasLoadedQueue ? (
        <PageLoadingSkeleton />
      ) : (
        <>
          <section
            aria-label="Prescription summary"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Prescriptions issued"
              value={prescriptions.length}
              detail="Medicines you have prescribed"
              icon={FileText}
            />
            <MetricCard
              label="Patients covered"
              value={patientCount}
              detail="Patients with issued prescriptions"
              icon={UsersRound}
            />
            <MetricCard
              label="Distinct medicines"
              value={medicineCount}
              detail="Unique medicine names prescribed"
              icon={Pill}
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

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
            <div className="space-y-6">
              <Card className="gap-0 shadow-xs">
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ClipboardList
                      className="size-4 text-teal-600"
                      aria-hidden="true"
                    />
                    New prescription
                  </CardTitle>
                  <CardDescription>
                    Prescriptions can only be created for appointments
                    assigned to your doctor account.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  {queueError ? (
                    <ErrorPanel
                      title={getQueueErrorTitle(queueError)}
                      error={queueError}
                      onRetry={() => {
                        void loadQueue();
                      }}
                    />
                  ) : (
                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-4"
                    >
                      <div className="space-y-1.5">
                        <Label
                          htmlFor="prescription-appointment"
                          className="text-xs font-medium text-slate-600"
                        >
                          Appointment
                        </Label>
                        <select
                          id="prescription-appointment"
                          value={form.appointmentId}
                          onChange={(event) =>
                            handleFieldChange(
                              "appointmentId",
                              event.target.value,
                            )
                          }
                          disabled={formDisabled}
                          aria-invalid={Boolean(formErrors.appointmentId)}
                          className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive md:text-sm dark:bg-input/30"
                        >
                          <option value="">
                            {isLoadingQueue
                              ? "Loading your appointments..."
                              : appointmentOptions.length === 0
                                ? "No appointments available"
                                : "Select an appointment"}
                          </option>
                          {appointmentOptions.map((appointment) => {
                            const patientName =
                              appointment.patient?.name?.trim() ||
                              "Patient record unavailable";

                            return (
                              <option
                                key={appointment._id}
                                value={appointment._id}
                              >
                                {patientName} · {formatDate(appointment.date)}{" "}
                                · {formatTime(appointment.startTime)} (
                                {appointment.status})
                              </option>
                            );
                          })}
                        </select>
                        <FormFieldError
                          message={formErrors.appointmentId}
                        />
                        {!isLoadingQueue &&
                          !queueError &&
                          appointmentOptions.length === 0 && (
                            <p className="text-xs leading-5 text-amber-700">
                              No appointments are currently assigned to you.
                              Prescriptions become available once a patient
                              books an appointment in your queue.
                            </p>
                          )}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label
                            htmlFor="prescription-medicine"
                            className="text-xs font-medium text-slate-600"
                          >
                            Medicine name
                          </Label>
                          <Input
                            id="prescription-medicine"
                            value={form.medicineName}
                            onChange={(event) =>
                              handleFieldChange(
                                "medicineName",
                                event.target.value,
                              )
                            }
                            placeholder="e.g. Amoxicillin"
                            maxLength={TEXT_LIMITS.medicineName}
                            disabled={formDisabled}
                            aria-invalid={Boolean(formErrors.medicineName)}
                          />
                          <FormFieldError
                            message={formErrors.medicineName}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label
                            htmlFor="prescription-dosage"
                            className="text-xs font-medium text-slate-600"
                          >
                            Dosage
                          </Label>
                          <Input
                            id="prescription-dosage"
                            value={form.dosage}
                            onChange={(event) =>
                              handleFieldChange("dosage", event.target.value)
                            }
                            placeholder="e.g. 500 mg"
                            maxLength={TEXT_LIMITS.dosage}
                            disabled={formDisabled}
                            aria-invalid={Boolean(formErrors.dosage)}
                          />
                          <FormFieldError message={formErrors.dosage} />
                        </div>

                        <div className="space-y-1.5">
                          <Label
                            htmlFor="prescription-frequency"
                            className="text-xs font-medium text-slate-600"
                          >
                            Frequency
                          </Label>
                          <Input
                            id="prescription-frequency"
                            value={form.frequency}
                            onChange={(event) =>
                              handleFieldChange(
                                "frequency",
                                event.target.value,
                              )
                            }
                            placeholder="e.g. Twice daily"
                            maxLength={TEXT_LIMITS.frequency}
                            disabled={formDisabled}
                            aria-invalid={Boolean(formErrors.frequency)}
                          />
                          <FormFieldError message={formErrors.frequency} />
                        </div>

                        <div className="space-y-1.5 sm:col-span-2">
                          <Label
                            htmlFor="prescription-duration"
                            className="text-xs font-medium text-slate-600"
                          >
                            Duration
                          </Label>
                          <Input
                            id="prescription-duration"
                            value={form.duration}
                            onChange={(event) =>
                              handleFieldChange("duration", event.target.value)
                            }
                            placeholder="e.g. 7 days"
                            maxLength={TEXT_LIMITS.duration}
                            disabled={formDisabled}
                            aria-invalid={Boolean(formErrors.duration)}
                          />
                          <FormFieldError message={formErrors.duration} />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label
                          htmlFor="prescription-instructions"
                          className="text-xs font-medium text-slate-600"
                        >
                          Instructions
                        </Label>
                        <textarea
                          id="prescription-instructions"
                          value={form.instructions}
                          onChange={(event) =>
                            handleFieldChange(
                              "instructions",
                              event.target.value,
                            )
                          }
                          placeholder="e.g. Take after meals with plenty of water."
                          maxLength={TEXT_LIMITS.instructions}
                          rows={4}
                          disabled={formDisabled}
                          aria-invalid={Boolean(formErrors.instructions)}
                          className="min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
                        />
                        <div className="flex items-center justify-between gap-3">
                          <FormFieldError
                            message={formErrors.instructions}
                          />
                          <span className="ml-auto text-xs text-slate-400">
                            {form.instructions.length}/
                            {TEXT_LIMITS.instructions}
                          </span>
                        </div>
                      </div>

                      {submitError && (
                        <ErrorPanel
                          compact
                          title={getSubmitErrorTitle(submitError)}
                          error={submitError}
                          onDismiss={() => setSubmitError(null)}
                        />
                      )}

                      <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs leading-5 text-slate-500">
                          All fields are required. The prescription is linked
                          to the selected appointment.
                        </p>
                        <Button
                          type="submit"
                          disabled={formDisabled}
                          className="shrink-0"
                        >
                          {isSubmitting ? (
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Plus className="size-4" aria-hidden="true" />
                          )}
                          {isSubmitting
                            ? "Creating..."
                            : "Create prescription"}
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>

              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xs">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-teal-600"
                  aria-hidden="true"
                />
                <p className="leading-6">
                  Prescription history and appointment ownership are verified
                  by the backend from your doctor session. Doctor and patient
                  identifiers are never supplied by the browser.
                </p>
              </div>
            </div>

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
                    ? "1 prescription issued from your doctor account."
                    : `${prescriptions.length} prescriptions issued from your doctor account.`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {hasLoadedHistory && historyError ? (
                  <ErrorPanel
                    title={getHistoryErrorTitle(historyError)}
                    error={historyError}
                    onRetry={() => {
                      void loadPrescriptions();
                    }}
                  />
                ) : !hasLoadedHistory ||
                  (isLoadingHistory && prescriptions.length === 0) ? (
                  <HistorySkeleton />
                ) : prescriptions.length === 0 ? (
                  <HistoryEmptyState />
                ) : (
                  prescriptions.map((prescription) => (
                    <PrescriptionCard
                      key={prescription._id}
                      prescription={prescription}
                      appointment={appointmentById.get(
                        prescription.appointment,
                      )}
                    />
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </DashboardPage>
  );
}
