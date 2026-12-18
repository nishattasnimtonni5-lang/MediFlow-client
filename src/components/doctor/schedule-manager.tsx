"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarDays,
  CalendarPlus,
  CalendarX,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock,
  Loader2,
  Lock,
  LogIn,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Stethoscope,
  Trash2,
  UserPlus,
  Video,
  X,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const SLOT_MODES = ["In-Person", "Online"] as const;
type SlotMode = (typeof SLOT_MODES)[number];

interface Slot {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: SlotMode;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

interface ErrorState {
  message: string;
  status: number;
}

interface SlotFormState {
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: string;
  mode: SlotMode;
}

type SlotFormErrors = Partial<Record<keyof SlotFormState, string>>;

const EMPTY_FORM: SlotFormState = {
  date: "",
  startTime: "",
  endTime: "",
  consultationFee: "",
  mode: "In-Person",
};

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

class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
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

function formatFee(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDuration(startTime: string, endTime: string): string {
  if (!TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime)) {
    return "";
  }

  const minutes = Math.max(
    0,
    timeToMinutes(endTime) - timeToMinutes(startTime),
  );

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes === 0
    ? `${hours}h`
    : `${hours}h ${remainingMinutes}m`;
}

function validateSlotForm(form: SlotFormState): SlotFormErrors {
  const errors: SlotFormErrors = {};

  if (!form.date.trim()) {
    errors.date = "Date is required.";
  } else if (!isValidDate(form.date)) {
    errors.date = "Enter a valid date in YYYY-MM-DD format.";
  }

  if (!form.startTime.trim()) {
    errors.startTime = "Start time is required.";
  } else if (!TIME_PATTERN.test(form.startTime)) {
    errors.startTime = "Enter a valid start time in HH:mm format.";
  }

  if (!form.endTime.trim()) {
    errors.endTime = "End time is required.";
  } else if (!TIME_PATTERN.test(form.endTime)) {
    errors.endTime = "Enter a valid end time in HH:mm format.";
  }

  if (
    !errors.startTime &&
    !errors.endTime &&
    TIME_PATTERN.test(form.startTime) &&
    TIME_PATTERN.test(form.endTime) &&
    timeToMinutes(form.endTime) <= timeToMinutes(form.startTime)
  ) {
    errors.endTime = "End time must be after start time.";
  }

  if (!form.consultationFee.trim()) {
    errors.consultationFee = "Consultation fee is required.";
  } else {
    const fee = Number(form.consultationFee);
    if (!Number.isFinite(fee) || fee < 0) {
      errors.consultationFee = "Enter a fee that is 0 or greater.";
    }
  }

  if (!SLOT_MODES.includes(form.mode)) {
    errors.mode = "Select a consultation mode.";
  }

  return errors;
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || "D").trim();
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

function toErrorState(error: unknown): ErrorState {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) {
      return {
        status: 401,
        message:
          "Your session has expired. Please sign in again to manage your schedule.",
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

async function fetchSlots(date: string): Promise<Slot[]> {
  const query = date ? `?date=${encodeURIComponent(date)}` : "";
  const data = await requestApi<Slot[]>(`/api/v1/slots${query}`);
  return Array.isArray(data) ? data : [];
}

async function requestApi<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: {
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

function ModeBadge({ mode }: { mode: SlotMode }) {
  const isOnline = mode === "Online";
  const Icon = isOnline ? Video : MapPin;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1",
        isOnline
          ? "bg-sky-50 text-sky-700 ring-sky-200"
          : "bg-teal-50 text-teal-700 ring-teal-200",
      )}
    >
      <Icon className="size-3.5" />
      {mode}
    </span>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="text-xl font-semibold leading-tight text-slate-900">
          {value}
        </p>
      </div>
    </div>
  );
}

function FormErrorBanner({ error }: { error: ErrorState }) {
  const isConflict = error.status === 409;
  const title =
    error.status === 409
      ? "Scheduling conflict"
      : error.status === 401
        ? "Session expired"
        : error.status === 400
          ? "Check the form"
          : "Unable to save slot";

  return (
    <div
      role="alert"
      className={cn(
        "rounded-lg border p-3 text-sm",
        isConflict
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-red-200 bg-red-50 text-red-800",
      )}
    >
      <div className="flex items-start gap-2">
        {isConflict ? (
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
        ) : (
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p
            className={cn(
              "mt-0.5 break-words",
              isConflict ? "text-amber-900" : "text-red-700",
            )}
          >
            {error.message}
          </p>
          {isConflict && (
            <p className="mt-1 text-xs text-amber-800">
              Choose a different date or adjust the times so this slot does not
              overlap an existing one.
            </p>
          )}
          {error.status === 401 && (
            <Link
              href="/signin"
              className="mt-1 inline-block text-xs font-semibold underline underline-offset-2"
            >
              Go to sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function ScheduleManager() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();

  const sessionUser = session?.user as
    | { name?: string | null; email?: string | null; role?: string | null }
    | undefined;
  const isDoctor = sessionUser?.role === "doctor";

  const [slots, setSlots] = useState<Slot[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [loadedFilter, setLoadedFilter] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<ErrorState | null>(null);
  const [dateFilter, setDateFilter] = useState("");
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [form, setForm] = useState<SlotFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<SlotFormErrors>({});
  const [formError, setFormError] = useState<ErrorState | null>(null);
  const [actionError, setActionError] = useState<ErrorState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const formCardRef = useRef<HTMLDivElement>(null);

  const loadSlots = useCallback(async (date: string) => {
    const requestId = ++requestIdRef.current;

    try {
      const data = await fetchSlots(date);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setLoadError(null);
      setSlots(data);
      setLoadedFilter(date);
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setSlots([]);
      setLoadedFilter(date);
      setLoadError(toErrorState(error));
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoadingSlots(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isDoctor) {
      requestIdRef.current += 1;
      return;
    }

    const requestId = ++requestIdRef.current;
    const requestedDate = dateFilter;

    fetchSlots(requestedDate)
      .then((data) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setLoadError(null);
        setSlots(data);
        setLoadedFilter(requestedDate);
      })
      .catch((error: unknown) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setSlots([]);
        setLoadedFilter(requestedDate);
        setLoadError(toErrorState(error));
      })
      .finally(() => {
        if (requestId === requestIdRef.current) {
          setIsLoadingSlots(false);
        }
      });
  }, [isDoctor, dateFilter]);

  function handleFilterChange(nextDate: string) {
    if (nextDate === dateFilter) {
      return;
    }

    setIsLoadingSlots(true);
    setLoadError(null);
    setDateFilter(nextDate);
  }

  function refreshSlots() {
    setIsLoadingSlots(true);
    setLoadError(null);
    void loadSlots(dateFilter);
  }

  useEffect(() => {
    if (!successMessage) {
      return;
    }

    const timer = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  function handleFieldChange<K extends keyof SlotFormState>(
    key: K,
    value: SlotFormState[K],
  ) {
    const nextForm = { ...form, [key]: value };
    setForm(nextForm);
    setFormError(null);

    if (key === "startTime" || key === "endTime") {
      const hasInvalidRange =
        Boolean(nextForm.startTime) &&
        Boolean(nextForm.endTime) &&
        TIME_PATTERN.test(nextForm.startTime) &&
        TIME_PATTERN.test(nextForm.endTime) &&
        timeToMinutes(nextForm.endTime) <=
          timeToMinutes(nextForm.startTime);

      setFieldErrors((previous) => ({
        ...previous,
        [key]: undefined,
        endTime: hasInvalidRange
          ? "End time must be after start time."
          : undefined,
      }));
      return;
    }

    setFieldErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function resetFormState() {
    setEditingSlotId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
  }

  function startEdit(slot: Slot) {
    setEditingSlotId(slot._id);
    setForm({
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      consultationFee: String(slot.consultationFee),
      mode: slot.mode,
    });
    setFieldErrors({});
    setFormError(null);
    setActionError(null);
    setPendingDeleteId(null);
    setSuccessMessage(null);

    window.requestAnimationFrame(() => {
      formCardRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  function cancelEdit() {
    resetFormState();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const errors = validateSlotForm(form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setFormError({
        status: 400,
        message: "Please fix the highlighted fields before saving this slot.",
      });
      return;
    }

    const payload = {
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      consultationFee: Number(form.consultationFee),
      mode: form.mode,
    };

    setIsSubmitting(true);
    setFormError(null);
    setActionError(null);
    setSuccessMessage(null);
    setPendingDeleteId(null);

    try {
      if (editingSlotId) {
        await requestApi<Slot>(
          `/api/v1/slots/${encodeURIComponent(editingSlotId)}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          },
        );

        setSuccessMessage("Slot updated successfully.");
        resetFormState();
      } else {
        await requestApi<Slot>("/api/v1/slots", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccessMessage(`Slot created for ${formatDate(payload.date)}.`);
        setFieldErrors({});
        setFormError(null);
        setForm((current) => ({
          ...EMPTY_FORM,
          date: current.date,
          mode: current.mode,
        }));
      }

      await loadSlots(dateFilter);
    } catch (error) {
      setFormError(toErrorState(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(slot: Slot) {
    setDeletingId(slot._id);
    setActionError(null);
    setSuccessMessage(null);

    try {
      await requestApi<Slot>(
        `/api/v1/slots/${encodeURIComponent(slot._id)}`,
        {
          method: "DELETE",
        },
      );

      setPendingDeleteId(null);

      if (editingSlotId === slot._id) {
        resetFormState();
      }

      setSuccessMessage("Slot deleted successfully.");
      await loadSlots(dateFilter);
    } catch (error) {
      setActionError(toErrorState(error));
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSwitchAccount() {
    try {
      await authClient.signOut();
    } catch {
      // Continue to sign-in even if the local sign-out request fails.
    }
    router.push("/signin");
    router.refresh();
  }

  const inPersonCount = slots.filter((slot) => slot.mode === "In-Person").length;
  const onlineCount = slots.filter((slot) => slot.mode === "Online").length;
  const showSkeleton =
    loadedFilter === null ||
    loadedFilter !== dateFilter ||
    (isLoadingSlots && slots.length === 0);
  const showStatsPlaceholder = showSkeleton || Boolean(loadError);

  return (
    <div className="min-h-screen bg-slate-50/70 py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500"
            >
              <Link href="/" className="transition-colors hover:text-teal-700">
                Home
              </Link>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span>Doctor Dashboard</span>
              <ChevronRight className="size-3.5" aria-hidden="true" />
              <span className="text-teal-700">Schedule &amp; Slots</span>
            </nav>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Manage Schedule &amp; Slots
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">
              Create and manage your consultation availability. Patients can
              book only the slots you publish here.
            </p>
          </div>

          {isDoctor && (
            <div className="inline-flex w-fit items-center gap-2.5 rounded-full border border-teal-100 bg-white py-1.5 pr-4 pl-1.5 shadow-xs">
              <span className="flex size-8 items-center justify-center rounded-full bg-teal-600 text-xs font-semibold text-white">
                {getInitials(sessionUser?.name, sessionUser?.email)}
              </span>
              <span className="min-w-0">
                <span className="block max-w-[220px] truncate text-sm font-semibold text-slate-800">
                  {sessionUser?.name || sessionUser?.email || "Doctor"}
                </span>
                <span className="block text-xs text-teal-700">
                  Doctor Account
                </span>
              </span>
            </div>
          )}
        </header>

        {isSessionPending ? (
          <div className="mt-8 flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-16 text-sm text-slate-500 shadow-xs">
            <Loader2 className="mr-2 size-4 animate-spin text-teal-600" />
            Checking your session...
          </div>
        ) : !isDoctor ? (
          <Card className="mx-auto mt-8 max-w-lg gap-0 shadow-xs">
            <CardHeader className="items-center px-6 pt-2 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                {session ? (
                  <Lock className="size-5" />
                ) : (
                  <Stethoscope className="size-5" />
                )}
              </div>
              <CardTitle className="mt-3 text-lg">
                {session
                  ? "Doctor access required"
                  : "Sign in to manage your schedule"}
              </CardTitle>
              <CardDescription className="mt-1 max-w-sm text-center">
                {session
                  ? "This page is only available to verified doctor accounts. You are currently signed in with a non-doctor account."
                  : "Use your doctor account to create and manage consultation slots."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col justify-center gap-2 px-6 pb-6 sm:flex-row">
              {session ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/")}
                  >
                    Back to home
                  </Button>
                  <Button
                    type="button"
                    onClick={() => void handleSwitchAccount()}
                  >
                    Sign out and switch account
                  </Button>
                </>
              ) : (
                <>
                  <Link
                    href="/signin"
                    className={cn(buttonVariants(), "h-9 px-4")}
                  >
                    <LogIn className="size-4" />
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "h-9 px-4",
                    )}
                  >
                    <UserPlus className="size-4" />
                    Create doctor account
                  </Link>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            {successMessage && (
              <div
                role="status"
                className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span className="font-medium">{successMessage}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSuccessMessage(null)}
                  className="rounded-md p-1 transition-colors hover:bg-emerald-100"
                  aria-label="Dismiss message"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}

            {actionError && (
              <div
                role="alert"
                className="mt-6 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <div className="flex items-start gap-2">
                  <CircleAlert className="mt-0.5 size-4 shrink-0" />
                  <div>
                    <p className="font-semibold">Action failed</p>
                    <p className="mt-0.5 text-red-700">{actionError.message}</p>
                    {actionError.status === 401 && (
                      <Link
                        href="/signin"
                        className="mt-1 inline-block text-xs font-semibold underline underline-offset-2"
                      >
                        Go to sign in
                      </Link>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActionError(null)}
                  className="rounded-md p-1 transition-colors hover:bg-red-100"
                  aria-label="Dismiss error"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
              <div
                ref={formCardRef}
                className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start"
              >
                <Card className="gap-0 shadow-xs">
                  <CardHeader className="border-b">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-lg">
                          {editingSlotId ? (
                            <Pencil className="size-4 text-teal-600" />
                          ) : (
                            <CalendarPlus className="size-4 text-teal-600" />
                          )}
                          {editingSlotId ? "Edit Slot" : "Create Slot"}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {editingSlotId
                            ? "Update the selected consultation slot and save your changes."
                            : "Add a new consultation slot to your schedule."}
                        </CardDescription>
                      </div>

                      {editingSlotId && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={cancelEdit}
                          disabled={isSubmitting}
                        >
                          <X className="size-3.5" />
                          Cancel
                        </Button>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="pt-4">
                    <form onSubmit={handleSubmit} noValidate>
                      <FieldGroup className="gap-4">
                        <Field
                          data-invalid={
                            fieldErrors.date ? "true" : undefined
                          }
                        >
                          <FieldLabel htmlFor="slot-date">
                            Date{" "}
                            <span
                              className="text-destructive"
                              aria-hidden="true"
                            >
                              *
                            </span>
                          </FieldLabel>
                          <Input
                            id="slot-date"
                            name="date"
                            type="date"
                            value={form.date}
                            onChange={(event) =>
                              handleFieldChange("date", event.target.value)
                            }
                            aria-invalid={Boolean(fieldErrors.date)}
                            aria-required="true"
                            disabled={isSubmitting}
                            required
                          />
                          {fieldErrors.date && (
                            <FieldError>{fieldErrors.date}</FieldError>
                          )}
                        </Field>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Field
                            data-invalid={
                              fieldErrors.startTime ? "true" : undefined
                            }
                          >
                            <FieldLabel htmlFor="slot-start-time">
                              Start Time{" "}
                              <span
                                className="text-destructive"
                                aria-hidden="true"
                              >
                                *
                              </span>
                            </FieldLabel>
                            <Input
                              id="slot-start-time"
                              name="startTime"
                              type="time"
                              value={form.startTime}
                              onChange={(event) =>
                                handleFieldChange(
                                  "startTime",
                                  event.target.value,
                                )
                              }
                              aria-invalid={Boolean(fieldErrors.startTime)}
                              aria-required="true"
                              disabled={isSubmitting}
                              required
                            />
                            {fieldErrors.startTime && (
                              <FieldError>{fieldErrors.startTime}</FieldError>
                            )}
                          </Field>

                          <Field
                            data-invalid={
                              fieldErrors.endTime ? "true" : undefined
                            }
                          >
                            <FieldLabel htmlFor="slot-end-time">
                              End Time{" "}
                              <span
                                className="text-destructive"
                                aria-hidden="true"
                              >
                                *
                              </span>
                            </FieldLabel>
                            <Input
                              id="slot-end-time"
                              name="endTime"
                              type="time"
                              value={form.endTime}
                              onChange={(event) =>
                                handleFieldChange("endTime", event.target.value)
                              }
                              aria-invalid={Boolean(fieldErrors.endTime)}
                              aria-required="true"
                              disabled={isSubmitting}
                              required
                            />
                            {fieldErrors.endTime && (
                              <FieldError>{fieldErrors.endTime}</FieldError>
                            )}
                          </Field>
                        </div>

                        <Field
                          data-invalid={
                            fieldErrors.consultationFee ? "true" : undefined
                          }
                        >
                          <FieldLabel htmlFor="slot-fee">
                            Consultation Fee{" "}
                            <span
                              className="text-destructive"
                              aria-hidden="true"
                            >
                              *
                            </span>
                          </FieldLabel>
                          <Input
                            id="slot-fee"
                            name="consultationFee"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            placeholder="e.g. 800"
                            value={form.consultationFee}
                            onChange={(event) =>
                              handleFieldChange(
                                "consultationFee",
                                event.target.value,
                              )
                            }
                            aria-invalid={Boolean(
                              fieldErrors.consultationFee,
                            )}
                            aria-required="true"
                            disabled={isSubmitting}
                            required
                          />
                          <FieldDescription className="text-xs">
                            Fee charged for this consultation.
                          </FieldDescription>
                          {fieldErrors.consultationFee && (
                            <FieldError>
                              {fieldErrors.consultationFee}
                            </FieldError>
                          )}
                        </Field>

                        <Field
                          data-invalid={fieldErrors.mode ? "true" : undefined}
                        >
                          <FieldTitle id="slot-mode-label">
                            Mode{" "}
                            <span
                              className="text-destructive"
                              aria-hidden="true"
                            >
                              *
                            </span>
                          </FieldTitle>
                          <RadioGroup
                            value={form.mode}
                            onValueChange={(value) =>
                              handleFieldChange("mode", value as SlotMode)
                            }
                            aria-labelledby="slot-mode-label"
                            disabled={isSubmitting}
                            className="grid grid-cols-2 gap-3"
                          >
                            {SLOT_MODES.map((mode) => {
                              const inputId = `slot-mode-${mode
                                .toLowerCase()
                                .replace(/[^a-z0-9]+/g, "-")}`;
                              const isSelected = form.mode === mode;
                              const Icon = mode === "Online" ? Video : MapPin;

                              return (
                                <div
                                  key={mode}
                                  className={cn(
                                    "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors",
                                    isSelected
                                      ? "border-teal-500 bg-teal-50 text-teal-800"
                                      : "border-input text-slate-700 hover:bg-slate-50",
                                  )}
                                >
                                  <RadioGroupItem
                                    value={mode}
                                    id={inputId}
                                    disabled={isSubmitting}
                                  />
                                  <Label
                                    htmlFor={inputId}
                                    className="flex cursor-pointer items-center gap-1.5 font-medium"
                                  >
                                    <Icon className="size-4" />
                                    {mode}
                                  </Label>
                                </div>
                              );
                            })}
                          </RadioGroup>
                          {fieldErrors.mode && (
                            <FieldError>{fieldErrors.mode}</FieldError>
                          )}
                        </Field>

                        {formError && <FormErrorBanner error={formError} />}

                        <Button
                          type="submit"
                          size="lg"
                          className="mt-1 h-10 w-full"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? (
                            <Loader2 className="animate-spin" />
                          ) : editingSlotId ? (
                            <Save />
                          ) : (
                            <Plus />
                          )}
                          {isSubmitting
                            ? editingSlotId
                              ? "Saving Changes..."
                              : "Creating Slot..."
                            : editingSlotId
                              ? "Save Changes"
                              : "Create Slot"}
                        </Button>
                      </FieldGroup>
                    </form>
                  </CardContent>
                </Card>
              </div>

              <div className="min-w-0 space-y-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <StatCard
                    icon={<CalendarDays className="size-5" />}
                    label={dateFilter ? "Slots on selected date" : "Total slots"}
                    value={showStatsPlaceholder ? "—" : slots.length}
                  />
                  <StatCard
                    icon={<MapPin className="size-5" />}
                    label="In-Person slots"
                    value={showStatsPlaceholder ? "—" : inPersonCount}
                  />
                  <StatCard
                    icon={<Video className="size-5" />}
                    label="Online slots"
                    value={showStatsPlaceholder ? "—" : onlineCount}
                  />
                </div>

                <Card className="gap-0 shadow-xs">
                  <CardHeader className="border-b">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <CalendarDays className="size-4 text-teal-600" />
                          Your Slots
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {dateFilter
                            ? `Showing slots for ${formatDate(dateFilter)}`
                            : "Showing all scheduled slots"}
                        </CardDescription>
                      </div>

                      <div className="flex flex-wrap items-end gap-2">
                        <div className="flex flex-col gap-1">
                          <Label
                            htmlFor="slot-date-filter"
                            className="text-xs text-slate-500"
                          >
                            Filter by date
                          </Label>
                          <Input
                            id="slot-date-filter"
                            name="slot-date-filter"
                            type="date"
                            value={dateFilter}
                            onChange={(event) =>
                              handleFilterChange(event.target.value)
                            }
                            className="h-9 w-[11.5rem] bg-white"
                          />
                        </div>

                        {dateFilter && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-9"
                            onClick={() => handleFilterChange("")}
                          >
                            Clear
                          </Button>
                        )}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-9"
                          onClick={refreshSlots}
                          disabled={isLoadingSlots}
                        >
                          <RefreshCw
                            className={cn(
                              "size-3.5",
                              isLoadingSlots && "animate-spin",
                            )}
                          />
                          Refresh
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-4">
                    {showSkeleton ? (
                      <div className="space-y-3" aria-busy="true">
                        {[0, 1, 2, 3].map((item) => (
                          <div
                            key={item}
                            className="h-16 animate-pulse rounded-lg bg-slate-100"
                          />
                        ))}
                        <span className="sr-only">Loading slots...</span>
                      </div>
                    ) : loadError ? (
                      <div
                        role="alert"
                        className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-10 text-center"
                      >
                        <CircleAlert className="size-8 text-red-500" />
                        <p className="mt-3 font-semibold text-red-800">
                          Could not load your slots
                        </p>
                        <p className="mt-1 max-w-md text-sm text-red-700">
                          {loadError.message}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={refreshSlots}
                          >
                            <RefreshCw className="size-3.5" />
                            Try again
                          </Button>
                          {loadError.status === 401 && (
                            <Link
                              href="/signin"
                              className={cn(
                                buttonVariants({ variant: "default", size: "sm" }),
                              )}
                            >
                              <LogIn className="size-3.5" />
                              Sign in
                            </Link>
                          )}
                        </div>
                      </div>
                    ) : slots.length === 0 ? (
                      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-12 text-center">
                        <div className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                          <CalendarX className="size-6" />
                        </div>
                        <p className="mt-3 font-semibold text-slate-900">
                          {dateFilter
                            ? "No slots on this date"
                            : "No slots yet"}
                        </p>
                        <p className="mt-1 max-w-sm text-sm text-slate-500">
                          {dateFilter
                            ? "There are no consultation slots scheduled for the selected date. Try another date or create a new slot."
                            : "Create your first consultation slot using the form to start accepting bookings."}
                        </p>
                        {dateFilter ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-4"
                            onClick={() => handleFilterChange("")}
                          >
                            Clear date filter
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            className="mt-4"
                            onClick={() => {
                              formCardRef.current?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                              });
                              document
                                .getElementById("slot-date")
                                ?.focus({ preventScroll: true });
                            }}
                          >
                            <Plus className="size-3.5" />
                            Create your first slot
                          </Button>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="hidden overflow-x-auto md:block">
                          <table className="w-full min-w-[620px] text-left text-sm">
                            <caption className="sr-only">
                              Your consultation slots
                            </caption>
                            <thead>
                              <tr className="border-b border-slate-200 text-xs tracking-wide text-slate-500 uppercase">
                                <th
                                  scope="col"
                                  className="py-2.5 pr-4 font-semibold"
                                >
                                  Date
                                </th>
                                <th
                                  scope="col"
                                  className="py-2.5 pr-4 font-semibold"
                                >
                                  Time
                                </th>
                                <th
                                  scope="col"
                                  className="py-2.5 pr-4 font-semibold"
                                >
                                  Mode
                                </th>
                                <th
                                  scope="col"
                                  className="py-2.5 pr-4 font-semibold"
                                >
                                  Fee
                                </th>
                                <th
                                  scope="col"
                                  className="py-2.5 text-right font-semibold"
                                >
                                  Actions
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {slots.map((slot) => {
                                const isEditing = editingSlotId === slot._id;
                                const isPendingDelete =
                                  pendingDeleteId === slot._id;
                                const isDeleting = deletingId === slot._id;

                                return (
                                  <tr
                                    key={slot._id}
                                    className={cn(
                                      "transition-colors",
                                      isEditing && "bg-teal-50/60",
                                      isPendingDelete && "bg-red-50/60",
                                    )}
                                  >
                                    <td className="py-3 pr-4 align-top">
                                      <p className="flex items-center gap-2 font-medium text-slate-900">
                                        <CalendarDays className="size-4 shrink-0 text-slate-400" />
                                        {formatDate(slot.date)}
                                      </p>
                                    </td>
                                    <td className="py-3 pr-4 align-top whitespace-nowrap">
                                      <p className="flex items-center gap-1.5 font-medium text-slate-900">
                                        <Clock className="size-4 shrink-0 text-slate-400" />
                                        {formatTime(slot.startTime)} &ndash;{" "}
                                        {formatTime(slot.endTime)}
                                      </p>
                                      <p className="mt-0.5 pl-[1.375rem] text-xs text-slate-500">
                                        {formatDuration(
                                          slot.startTime,
                                          slot.endTime,
                                        )}
                                      </p>
                                    </td>
                                    <td className="py-3 pr-4 align-top">
                                      <ModeBadge mode={slot.mode} />
                                    </td>
                                    <td className="py-3 pr-4 align-top font-medium text-slate-900">
                                      {formatFee(slot.consultationFee)}
                                    </td>
                                    <td className="py-3 text-right align-top">
                                      {isPendingDelete ? (
                                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                                          <span className="text-xs font-medium text-red-700">
                                            Delete this slot?
                                          </span>
                                          <Button
                                            type="button"
                                            variant="destructive"
                                            size="xs"
                                            onClick={() =>
                                              void handleDelete(slot)
                                            }
                                            disabled={isDeleting}
                                          >
                                            {isDeleting ? (
                                              <Loader2 className="size-3 animate-spin" />
                                            ) : (
                                              <Trash2 className="size-3" />
                                            )}
                                            {isDeleting
                                              ? "Deleting..."
                                              : "Confirm"}
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            onClick={() =>
                                              setPendingDeleteId(null)
                                            }
                                            disabled={isDeleting}
                                          >
                                            Cancel
                                          </Button>
                                        </div>
                                      ) : (
                                        <div className="flex items-center justify-end gap-1">
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            onClick={() => startEdit(slot)}
                                            aria-label={`Edit slot on ${slot.date} from ${slot.startTime} to ${slot.endTime}`}
                                          >
                                            <Pencil className="size-3" />
                                            Edit
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                            onClick={() =>
                                              setPendingDeleteId(slot._id)
                                            }
                                            aria-label={`Delete slot on ${slot.date} from ${slot.startTime} to ${slot.endTime}`}
                                          >
                                            <Trash2 className="size-3" />
                                            Delete
                                          </Button>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <ul className="space-y-3 md:hidden">
                          {slots.map((slot) => {
                            const isEditing = editingSlotId === slot._id;
                            const isPendingDelete =
                              pendingDeleteId === slot._id;
                            const isDeleting = deletingId === slot._id;

                            return (
                              <li
                                key={slot._id}
                                className={cn(
                                  "rounded-xl border border-slate-200 bg-white p-4 shadow-xs",
                                  isEditing && "border-teal-300 bg-teal-50/40",
                                  isPendingDelete &&
                                    "border-red-200 bg-red-50/50",
                                )}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                      <CalendarDays className="size-4 shrink-0 text-slate-400" />
                                      {formatDate(slot.date)}
                                    </p>
                                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-700">
                                      <Clock className="size-4 shrink-0 text-slate-400" />
                                      {formatTime(slot.startTime)} &ndash;{" "}
                                      {formatTime(slot.endTime)}
                                    </p>
                                    <p className="mt-0.5 pl-[1.375rem] text-xs text-slate-500">
                                      {formatDuration(
                                        slot.startTime,
                                        slot.endTime,
                                      )}
                                    </p>
                                  </div>
                                  <ModeBadge mode={slot.mode} />
                                </div>

                                <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                                  <div>
                                    <span className="block text-xs text-slate-500">
                                      Consultation Fee
                                    </span>
                                    <span className="text-sm font-semibold text-slate-900">
                                      {formatFee(slot.consultationFee)}
                                    </span>
                                  </div>

                                  {!isPendingDelete && (
                                    <div className="flex items-center gap-1">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        onClick={() => startEdit(slot)}
                                        aria-label={`Edit slot on ${slot.date} from ${slot.startTime} to ${slot.endTime}`}
                                      >
                                        <Pencil className="size-3" />
                                        Edit
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                        onClick={() =>
                                          setPendingDeleteId(slot._id)
                                        }
                                        aria-label={`Delete slot on ${slot.date} from ${slot.startTime} to ${slot.endTime}`}
                                      >
                                        <Trash2 className="size-3" />
                                        Delete
                                      </Button>
                                    </div>
                                  )}
                                </div>

                                {isPendingDelete && (
                                  <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
                                    <span className="mr-auto text-xs font-medium text-red-700">
                                      Delete this slot?
                                    </span>
                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="xs"
                                      onClick={() => void handleDelete(slot)}
                                      disabled={isDeleting}
                                    >
                                      {isDeleting ? (
                                        <Loader2 className="size-3 animate-spin" />
                                      ) : (
                                        <Trash2 className="size-3" />
                                      )}
                                      {isDeleting ? "Deleting..." : "Confirm"}
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="xs"
                                      onClick={() => setPendingDeleteId(null)}
                                      disabled={isDeleting}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
