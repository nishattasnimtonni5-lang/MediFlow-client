"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  BellRing,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock,
  Loader2,
  RefreshCw,
  Stethoscope,
  Ticket,
  Timer,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  fetchMyQueueForAppointment,
  fetchMyQueues,
  formatQueueClockTime,
  formatQueueDate,
  formatQueueTimestamp,
  type PatientQueueItem,
  type PatientQueueListResponse,
} from "@/lib/queue";
import { cn } from "@/lib/utils";
import { QueueProgressIndicator } from "@/components/queue/QueueProgressIndicator";
import { QueueStatusBadge } from "@/components/queue/QueueStatusBadge";
import { useQueuePolling } from "@/components/queue/use-queue-polling";

interface QueueNotification {
  id: string;
  message: string;
  tone: "info" | "success" | "warning" | "error";
  createdAt: string;
}

interface NotificationPlan {
  message: string;
  title: string;
  tone: QueueNotification["tone"];
}

function planQueueNotification(
  item: PatientQueueItem,
  previous: PatientQueueItem | undefined,
  hadPreviousSnapshot: boolean,
): NotificationPlan | null {
  const doctorLabel = item.doctor?.name ? `Dr. ${item.doctor.name}` : "your doctor";

  if (!previous) {
    if (!hadPreviousSnapshot) {
      return null;
    }
    return {
      title: "Queue token assigned",
      message: `Token #${item.tokenNumber} was assigned to your appointment with ${doctorLabel}.`,
      tone: "info",
    };
  }

  if (previous.status !== item.status) {
    if (item.status === "Almost Your Turn") {
      return {
        title: "Your turn is approaching",
        message: `Token #${item.tokenNumber} is next. Please get ready for ${doctorLabel}.`,
        tone: "warning",
      };
    }
    if (item.status === "In Consultation") {
      return {
        title: "Consultation started",
        message: `Token #${item.tokenNumber} is now in consultation with ${doctorLabel}.`,
        tone: "success",
      };
    }
    if (item.status === "Completed") {
      return {
        title: "Consultation completed",
        message: `Your consultation for token #${item.tokenNumber} is complete.`,
        tone: "success",
      };
    }
    if (item.status === "Cancelled") {
      return {
        title: "Queue entry cancelled",
        message:
          item.cancelledReason === "Skipped"
            ? `Token #${item.tokenNumber} was skipped by the doctor.`
            : `Your queue entry for token #${item.tokenNumber} was cancelled.`,
        tone: "error",
      };
    }
    return {
      title: "Queue status updated",
      message: `Your queue status is now ${item.status}.`,
      tone: "info",
    };
  }

  if (
    item.status === "Waiting" &&
    item.patientsAhead < previous.patientsAhead &&
    item.patientsAhead <= 1
  ) {
    return {
      title: "Your turn is approaching",
      message: `Only ${item.patientsAhead} patient${item.patientsAhead === 1 ? "" : "s"} ahead of token #${item.tokenNumber}.`,
      tone: "warning",
    };
  }

  return null;
}

function sendBrowserNotification(title: string, body: string) {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    window.Notification.permission !== "granted"
  ) {
    return;
  }
  try {
    new window.Notification(title, { body, tag: "mediflow-queue" });
  } catch {
    // Browser notification failures should never break the dashboard.
  }
}

const NOTIFICATION_TONES: Record<QueueNotification["tone"], string> = {
  info: "border-sky-200 bg-sky-50 text-sky-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-300 bg-amber-50 text-amber-950",
  error: "border-rose-200 bg-rose-50 text-rose-900",
};

function QueueMetric({
  label,
  value,
  detail,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  detail?: string;
  icon: typeof Clock;
  tone?: "default" | "primary" | "amber" | "emerald";
}) {
  const toneClasses = {
    default: "border-slate-200 bg-slate-50 text-slate-700",
    primary: "border-teal-200 bg-teal-50 text-teal-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  }[tone];

  return (
    <div className={cn("rounded-2xl border p-4", toneClasses)}>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide opacity-80">
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
        {value}
      </p>
      {detail && <p className="mt-1 text-xs text-slate-600">{detail}</p>}
    </div>
  );
}

function PatientQueueCard({ item }: { item: PatientQueueItem }) {
  const doctorName = item.doctor?.name
    ? `Dr. ${item.doctor.name}`
    : "Doctor";
  const isActive =
    item.status === "Waiting" ||
    item.status === "Almost Your Turn" ||
    item.status === "In Consultation";
  const waitValue =
    item.status === "In Consultation"
      ? "Now"
      : item.status === "Completed" || item.status === "Cancelled"
        ? "—"
        : `${item.estimatedWaitMinutes} min`;

  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition",
        item.status === "Almost Your Turn"
          ? "border-amber-300 ring-2 ring-amber-100"
          : item.status === "In Consultation"
            ? "border-teal-300 ring-2 ring-teal-100"
            : "border-slate-200",
      )}
    >
      {item.status === "Almost Your Turn" && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          <BellRing className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="font-medium">
            Your turn is approaching — token #{item.tokenNumber} is next. Please
            stay nearby.
          </p>
        </div>
      )}

      {item.status === "In Consultation" && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 text-sm text-teal-900">
          <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="font-medium">
            Your consultation is in progress with {doctorName}.
          </p>
        </div>
      )}

      {item.isPaused && isActive && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            The doctor has paused this queue. Wait estimates will resume when
            the queue is resumed.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-100">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-slate-950">
                {doctorName}
              </h3>
              <p className="truncate text-sm text-slate-600">
                {[item.doctor?.specialization, item.doctor?.hospital]
                  .filter(Boolean)
                  .join(" · ") || "Specialist consultation"}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {formatQueueDate(item.appointmentDate)}
            </span>
            {item.startTime && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatQueueClockTime(item.startTime)}
                {item.endTime ? ` – ${formatQueueClockTime(item.endTime)}` : ""}
              </span>
            )}
            {item.mode && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-600">
                {item.mode}
              </span>
            )}
          </div>
        </div>

        <QueueStatusBadge status={item.status} className="self-start" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <QueueMetric
          label="Your token"
          value={`#${item.tokenNumber}`}
          detail={
            item.queuePosition
              ? `Position ${item.queuePosition} in waiting line`
              : undefined
          }
          icon={Ticket}
          tone="primary"
        />
        <QueueMetric
          label="Now serving"
          value={
            item.currentServingToken
              ? `#${item.currentServingToken}`
              : "—"
          }
          detail={
            item.currentServingToken ? "Currently with doctor" : "No active consultation"
          }
          icon={Stethoscope}
        />
        <QueueMetric
          label="Patients ahead"
          value={
            isActive && item.status !== "In Consultation"
              ? String(item.patientsAhead)
              : "—"
          }
          detail={
            item.status === "In Consultation"
              ? "You are being seen"
              : `${item.activeQueueLength} active in queue`
          }
          icon={Users}
          tone={item.patientsAhead <= 1 && item.status === "Almost Your Turn" ? "amber" : "default"}
        />
        <QueueMetric
          label="Estimated wait"
          value={waitValue}
          detail={`Avg consultation ${item.averageConsultationMinutes} min`}
          icon={Timer}
          tone={item.status === "Completed" ? "emerald" : "default"}
        />
      </div>

      <div className="mt-5">
        <QueueProgressIndicator
          progressPercent={item.progressPercent}
          status={item.status}
          tokenNumber={item.tokenNumber}
          currentServingToken={item.currentServingToken}
          patientsAhead={
            item.status === "In Consultation" ? 0 : item.patientsAhead
          }
        />
      </div>

      {item.status === "Cancelled" && item.cancelledReason && (
        <p className="mt-3 text-xs font-medium text-rose-700">
          Reason: {item.cancelledReason}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>
          Last updated{" "}
          <span className="font-medium text-slate-700">
            {formatQueueTimestamp(item.lastUpdatedAt)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isActive ? "animate-pulse bg-emerald-500" : "bg-slate-300",
            )}
            aria-hidden="true"
          />
          {isActive ? "Live queue tracking" : "Queue entry closed"}
        </span>
      </div>
    </article>
  );
}

export function PatientQueueTracker({
  appointmentId,
  showHeading = true,
}: {
  appointmentId?: string;
  showHeading?: boolean;
}) {
  const [notifications, setNotifications] = useState<QueueNotification[]>([]);
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | "unsupported" | "loading"
  >("loading");
  const previousItemsRef = useRef<Map<string, PatientQueueItem> | null>(null);
  const timersRef = useRef<number[]>([]);

  const fetchQueues = useCallback(
    async (signal: AbortSignal): Promise<PatientQueueListResponse> => {
      if (appointmentId) {
        const item = await fetchMyQueueForAppointment(appointmentId, signal);
        return {
          items: [item],
          generatedAt: new Date().toISOString(),
          pollIntervalMs: 5000,
        };
      }
      return fetchMyQueues(signal);
    },
    [appointmentId],
  );

  const { data, error, loading, refreshing, refresh } = useQueuePolling(
    fetchQueues,
    { intervalMs: 5000, key: appointmentId ?? "patient-queue" },
  );

  useEffect(() => {
    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      if (cancelled) {
        return;
      }
      if (!("Notification" in window)) {
        setBrowserPermission("unsupported");
        return;
      }
      setBrowserPermission(window.Notification.permission);
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!data) {
      return;
    }

    const previousMap = previousItemsRef.current;
    const nextMap = new Map(
      data.items.map((item) => [item.appointmentId, item]),
    );

    if (previousMap !== null) {
      const created: QueueNotification[] = [];
      for (const item of data.items) {
        const plan = planQueueNotification(
          item,
          previousMap.get(item.appointmentId),
          true,
        );
        if (!plan) {
          continue;
        }
        const notification: QueueNotification = {
          id: `${item.entryId}-${item.status}-${Date.now()}-${created.length}`,
          message: plan.message,
          tone: plan.tone,
          createdAt: new Date().toISOString(),
        };
        created.push(notification);
        sendBrowserNotification(plan.title, plan.message);
      }

      if (created.length > 0) {
        const flushTimer = window.setTimeout(() => {
          setNotifications((current) => [...created, ...current].slice(0, 3));
          for (const notification of created) {
            const timer = window.setTimeout(() => {
              setNotifications((current) =>
                current.filter((item) => item.id !== notification.id),
              );
            }, 15000);
            timersRef.current.push(timer);
          }
        }, 0);
        timersRef.current.push(flushTimer);
      }
    }

    previousItemsRef.current = nextMap;
  }, [data]);

  useEffect(
    () => () => {
      for (const timer of timersRef.current) {
        window.clearTimeout(timer);
      }
      timersRef.current = [];
    },
    [],
  );

  const requestBrowserAlerts = async () => {
    if (
      typeof window === "undefined" ||
      !("Notification" in window)
    ) {
      return;
    }
    try {
      const permission = await window.Notification.requestPermission();
      setBrowserPermission(permission);
    } catch {
      // Ignore permission prompt errors (for example in restricted iframes).
    }
  };

  const items = data?.items ?? [];

  return (
    <section
      aria-label="Live hospital queue tracker"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {showHeading && (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
              Live queue
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">
              Live Hospital Queue Tracker
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Track your token, patients ahead, and estimated wait time in real
              time. Queue information is only shown for your own appointments.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {browserPermission === "default" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={requestBrowserAlerts}
              >
                <Bell className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Enable alerts
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading || refreshing}
            >
              <RefreshCw
                className={cn(
                  "mr-1.5 h-3.5 w-3.5",
                  (loading || refreshing) && "animate-spin",
                )}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>
        </div>
      )}

      {!showHeading && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Updates automatically every few seconds
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {browserPermission === "default" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={requestBrowserAlerts}
              >
                <Bell className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Enable alerts
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading || refreshing}
            >
              <RefreshCw
                className={cn(
                  "mr-1.5 h-3.5 w-3.5",
                  (loading || refreshing) && "animate-spin",
                )}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>
        </div>
      )}

      {notifications.length > 0 && (
        <div className="mb-5 space-y-2" aria-live="polite">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              role="status"
              className={cn(
                "flex items-start justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm shadow-sm",
                NOTIFICATION_TONES[notification.tone],
              )}
            >
              <div className="flex items-start gap-2">
                {notification.tone === "success" ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <BellRing
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <p className="font-medium">{notification.message}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setNotifications((current) =>
                    current.filter((item) => item.id !== notification.id),
                  )
                }
                className="rounded-md p-0.5 opacity-70 transition hover:bg-black/5 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {data && error && (
        <div
          role="alert"
          className="mb-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="inline-flex items-start gap-2">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error} Showing the last queue update.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
          >
            Retry
          </Button>
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-4" aria-label="Loading queue tracker">
          {[0, 1].map((index) => (
            <div
              key={index}
              className="animate-pulse rounded-2xl border border-slate-200 p-5"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-200" />
                  <div className="space-y-2">
                    <div className="h-4 w-40 rounded bg-slate-200" />
                    <div className="h-3 w-28 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="h-6 w-24 rounded-full bg-slate-100" />
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((cell) => (
                  <div
                    key={cell}
                    className="h-24 rounded-2xl bg-slate-100"
                  />
                ))}
              </div>
              <div className="mt-5 h-2 rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      ) : error && !data ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-10 text-center"
        >
          <CircleAlert className="h-8 w-8 text-rose-500" aria-hidden="true" />
          <div>
            <p className="font-semibold text-rose-900">
              Unable to load your queue
            </p>
            <p className="mt-1 text-sm text-rose-700">{error}</p>
          </div>
          <Button type="button" onClick={() => void refresh()}>
            <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm ring-1 ring-inset ring-slate-200">
            <Ticket className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-slate-900">
              No queue entries yet
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Confirmed appointments automatically join the live queue and
              receive a token. Pending or unpaid appointments do not receive a
              queue position.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <PatientQueueCard key={item.entryId} item={item} />
          ))}
        </div>
      )}

      {refreshing && data && (
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Checking for queue updates…
        </div>
      )}
    </section>
  );
}
