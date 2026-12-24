"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock,
  ListOrdered,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  SkipForward,
  Stethoscope,
  Timer,
  UsersRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
} from "@/components/dashboard/dashboard-ui";
import {
  completeDoctorConsultation,
  fetchDoctorQueue,
  formatLocalQueueDate,
  formatQueueClockTime,
  formatQueueDate,
  formatQueueTimestamp,
  pauseDoctorQueue,
  resumeDoctorQueue,
  skipDoctorQueuePatient,
  startDoctorConsultation,
  updateDoctorQueueSettings,
  type DoctorQueueResponse,
  type QueueDoctorPatientView,
} from "@/lib/queue";
import { cn } from "@/lib/utils";
import { QueueStatusBadge } from "@/components/queue/QueueStatusBadge";
import { useQueuePolling } from "@/components/queue/use-queue-polling";

type ConfirmAction = {
  type: "complete" | "skip";
  entry: QueueDoctorPatientView;
};

type Feedback = {
  tone: "success" | "error";
  message: string;
};

function PatientRow({
  entry,
  isNext,
  canStart,
  busy,
  onStart,
  onComplete,
  onSkip,
}: {
  entry: QueueDoctorPatientView;
  isNext?: boolean;
  canStart: boolean;
  busy: boolean;
  onStart: (entry: QueueDoctorPatientView) => void;
  onComplete?: (entry: QueueDoctorPatientView) => void;
  onSkip: (entry: QueueDoctorPatientView) => void;
}) {
  return (
    <li
      className={cn(
        "flex flex-col gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center sm:justify-between",
        isNext
          ? "border-amber-200 bg-amber-50/50"
          : "border-slate-200 bg-white",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-sm font-bold",
            isNext
              ? "border-amber-200 bg-amber-100 text-amber-800"
              : "border-slate-200 bg-slate-50 text-slate-700",
          )}
        >
          #{entry.tokenNumber}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold text-slate-950">
              {entry.patientName || "Patient"}
            </p>
            <QueueStatusBadge status={entry.status} size="sm" />
            {isNext && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                Next
              </span>
            )}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatQueueClockTime(entry.startTime)}
              {entry.endTime ? ` – ${formatQueueClockTime(entry.endTime)}` : ""}
            </span>
            {entry.mode && (
              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-600">
                {entry.mode}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {onComplete && (
          <Button
            type="button"
            size="sm"
            onClick={() => onComplete(entry)}
            disabled={busy}
          >
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Complete
          </Button>
        )}
        {!onComplete && (
          <Button
            type="button"
            size="sm"
            onClick={() => onStart(entry)}
            disabled={!canStart || busy}
            title={
              canStart
                ? "Start consultation"
                : "Complete or skip the current consultation first"
            }
          >
            <Stethoscope className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Start consultation
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-rose-200 text-rose-700 hover:bg-rose-50"
          onClick={() => onSkip(entry)}
          disabled={busy}
        >
          <SkipForward className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Skip
        </Button>
      </div>
    </li>
  );
}

function QueueHistoryList({
  title,
  entries,
  emptyMessage,
  tone,
}: {
  title: string;
  entries: QueueDoctorPatientView[];
  emptyMessage: string;
  tone: "completed" | "cancelled";
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            tone === "completed"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-700",
          )}
        >
          {entries.length}
        </span>
      </div>
      {entries.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-5 text-center text-sm text-slate-500">
          {emptyMessage}
        </p>
      ) : (
        <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
          {entries.map((entry) => (
            <li
              key={entry.entryId}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  <span className="mr-1.5 font-bold text-slate-700">
                    #{entry.tokenNumber}
                  </span>
                  {entry.patientName || "Patient"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatQueueClockTime(entry.startTime)}
                  {tone === "cancelled" && entry.cancelledReason
                    ? ` · ${entry.cancelledReason}`
                    : ""}
                </p>
              </div>
              <span className="shrink-0 text-xs text-slate-500">
                {tone === "completed"
                  ? formatQueueTimestamp(entry.completedAt)
                  : formatQueueTimestamp(entry.cancelledAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function DoctorQueueManager() {
  const [today] = useState(() => formatLocalQueueDate(new Date()));
  const [date, setDate] = useState(today);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [averageDraft, setAverageDraft] = useState<{
    key: string;
    value: string;
  } | null>(null);

  const fetchQueue = useCallback(
    (signal: AbortSignal) => fetchDoctorQueue(date, signal),
    [date],
  );

  const {
    data,
    error,
    loading,
    refreshing,
    refresh,
    replaceData,
  } = useQueuePolling(fetchQueue, {
    intervalMs: 5000,
    key: date,
    enabled: Boolean(date),
  });

  const averageSettingsKey = data
    ? `${data.date}:${data.averageConsultationMinutes}`
    : "";
  const averageMinutesInput =
    averageDraft && averageDraft.key === averageSettingsKey
      ? averageDraft.value
      : data
        ? String(data.averageConsultationMinutes)
        : "10";

  useEffect(() => {
    if (!confirmAction) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmAction(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmAction]);

  const runAction = async (
    key: string,
    action: () => Promise<DoctorQueueResponse>,
    successMessage: string,
  ) => {
    setBusyAction(key);
    setFeedback(null);
    try {
      const updated = await action();
      replaceData(updated);
      setFeedback({ tone: "success", message: successMessage });
    } catch (caught) {
      setFeedback({
        tone: "error",
        message:
          caught instanceof Error
            ? caught.message
            : "The queue action could not be completed.",
      });
      void refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const handleStart = (entry: QueueDoctorPatientView) => {
    void runAction(
      `start:${entry.entryId}`,
      () => startDoctorConsultation(entry.entryId),
      `Consultation started for token #${entry.tokenNumber}.`,
    );
  };

  const handleConfirmAction = () => {
    if (!confirmAction) {
      return;
    }
    const { type, entry } = confirmAction;
    setConfirmAction(null);
    if (type === "complete") {
      void runAction(
        `complete:${entry.entryId}`,
        () => completeDoctorConsultation(entry.entryId),
        `Consultation completed for token #${entry.tokenNumber}.`,
      );
    } else {
      void runAction(
        `skip:${entry.entryId}`,
        () => skipDoctorQueuePatient(entry.entryId),
        `Token #${entry.tokenNumber} was skipped and removed from the waiting queue.`,
      );
    }
  };

  const handleTogglePause = () => {
    if (!data) {
      return;
    }
    const wasPaused = data.isPaused;
    void runAction(
      "toggle-pause",
      () =>
        wasPaused ? resumeDoctorQueue(date) : pauseDoctorQueue(date),
      wasPaused ? "Queue resumed." : "Queue paused. New consultations are on hold.",
    );
  };

  const handleSaveSettings = () => {
    const parsed = Number(averageMinutesInput);
    if (
      !Number.isInteger(parsed) ||
      parsed < 1 ||
      parsed > 240
    ) {
      setFeedback({
        tone: "error",
        message: "Average consultation time must be a whole number between 1 and 240 minutes.",
      });
      return;
    }
    void runAction(
      "settings",
      () => updateDoctorQueueSettings(date, parsed),
      "Average consultation duration updated. Wait estimates were recalculated.",
    );
  };

  const busy = busyAction !== null;
  const waiting = data?.waiting ?? [];
  const canStartNew =
    Boolean(data) && !data?.isPaused && !data?.currentServing && !busy;

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Queue management"
        title="Live Hospital Queue"
        description="Manage your daily patient queue in token order. Confirmed appointments join automatically and patients see updates without refreshing."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="doctor-queue-date">
              Queue date
            </label>
            <input
              id="doctor-queue-date"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setFeedback(null);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-xs focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDate(today || formatLocalQueueDate(new Date()))}
            >
              <CalendarDays className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Today
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              disabled={loading || refreshing || !date}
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
            <Button
              type="button"
              size="sm"
              variant={data?.isPaused ? "default" : "outline"}
              onClick={handleTogglePause}
              disabled={!data || busy}
            >
              {data?.isPaused ? (
                <Play className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pause className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              )}
              {data?.isPaused ? "Resume queue" : "Pause queue"}
            </Button>
          </div>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2 font-medium text-slate-700">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Live · updates automatically every 5 seconds
          </span>
          <span>
            Last updated:{" "}
            <span className="font-medium text-slate-800">
              {formatQueueTimestamp(data?.lastUpdatedAt)}
            </span>
          </span>
          {date && (
            <span className="hidden sm:inline">
              Queue date:{" "}
              <span className="font-medium text-slate-800">
                {formatQueueDate(date)}
              </span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Timer className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <label
            htmlFor="average-consultation-minutes"
            className="text-xs font-medium text-slate-700"
          >
            Avg consultation (min)
          </label>
          <input
            id="average-consultation-minutes"
            type="number"
            min={1}
            max={240}
            step={1}
            value={averageMinutesInput}
            onChange={(event) =>
              setAverageDraft({
                key: averageSettingsKey,
                value: event.target.value,
              })
            }
            className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSaveSettings}
            disabled={!data || busy}
          >
            Save
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          className={cn(
            "mb-5 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm",
            feedback.tone === "error"
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900",
          )}
        >
          <span className="inline-flex items-start gap-2 font-medium">
            {feedback.tone === "error" ? (
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-md p-0.5 opacity-70 transition hover:bg-black/5 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {data && error && (
        <div
          role="alert"
          className="mb-5 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"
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

      {(!date || (loading && !data)) ? (
        <div className="space-y-4" aria-label="Loading doctor queue">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
              />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
          </div>
        </div>
      ) : !data && error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-12 text-center"
        >
          <CircleAlert className="h-8 w-8 text-rose-500" aria-hidden="true" />
          <div>
            <p className="font-semibold text-rose-900">
              Unable to load the queue
            </p>
            <p className="mt-1 text-sm text-rose-700">{error}</p>
          </div>
          <Button type="button" onClick={() => void refresh()}>
            <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : data ? (
        <>
          {data.isPaused && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-xl border border-slate-300 bg-slate-100 px-4 py-3 text-sm text-slate-800"
            >
              <Pause className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Queue is paused</p>
                <p className="mt-0.5 text-slate-600">
                  Patients cannot be moved into consultation while the queue is
                  paused. Resume the queue to continue.
                </p>
              </div>
            </div>
          )}

          <section
            aria-label="Queue statistics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Total appointments"
              value={data.stats.total}
              detail={formatQueueDate(data.date)}
              icon={CalendarDays}
            />
            <MetricCard
              label="Waiting patients"
              value={data.stats.waiting}
              detail="In token order"
              icon={UsersRound}
            />
            <MetricCard
              label="Now serving"
              value={
                data.currentServing
                  ? `#${data.currentServing.tokenNumber}`
                  : "—"
              }
              detail={
                data.currentServing
                  ? data.currentServing.patientName || "Patient"
                  : data.isPaused
                    ? "Queue paused"
                    : "No active consultation"
              }
              icon={Stethoscope}
            />
            <MetricCard
              label="Completed"
              value={data.stats.completed}
              detail={`${data.stats.cancelled} cancelled or skipped`}
              icon={CheckCircle2}
            />
          </section>

          {data.stats.total === 0 ? (
            <div className="mt-5 flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center shadow-sm">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-200">
                <ListOrdered className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold text-slate-900">
                  No confirmed appointments in this queue
                </p>
                <p className="mx-auto mt-1 max-w-lg text-sm text-slate-600">
                  Only Confirmed appointments for {formatQueueDate(data.date)}{" "}
                  are added to the queue automatically. Pending, unpaid, or
                  cancelled appointments do not receive a token.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-950">
                      Currently serving
                    </h2>
                    <QueueStatusBadge
                      status={data.currentServing ? "In Consultation" : "Waiting"}
                      size="sm"
                    />
                  </div>
                  {data.currentServing ? (
                    <div className="mt-4">
                      <div className="flex items-start justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-lg font-bold text-white shadow-sm">
                            #{data.currentServing.tokenNumber}
                          </span>
                          <div>
                            <p className="text-base font-semibold text-slate-950">
                              {data.currentServing.patientName || "Patient"}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600">
                              {formatQueueClockTime(data.currentServing.startTime)}
                              {data.currentServing.endTime
                                ? ` – ${formatQueueClockTime(data.currentServing.endTime)}`
                                : ""}
                              {data.currentServing.mode
                                ? ` · ${data.currentServing.mode}`
                                : ""}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Started at{" "}
                              {formatQueueTimestamp(data.currentServing.startedAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              type: "complete",
                              entry: data.currentServing!,
                            })
                          }
                          disabled={busy}
                        >
                          <CheckCircle2
                            className="mr-1.5 h-4 w-4"
                            aria-hidden="true"
                          />
                          Mark consultation completed
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="border-rose-200 text-rose-700 hover:bg-rose-50"
                          onClick={() =>
                            setConfirmAction({
                              type: "skip",
                              entry: data.currentServing!,
                            })
                          }
                          disabled={busy}
                        >
                          <SkipForward
                            className="mr-1.5 h-4 w-4"
                            aria-hidden="true"
                          />
                          Skip patient
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
                      <Stethoscope
                        className="mx-auto h-6 w-6 text-slate-400"
                        aria-hidden="true"
                      />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        No patient is in consultation
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Start the next waiting patient when you are ready.
                      </p>
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-950">
                      Next patient
                    </h2>
                    {data.nextPatient && (
                      <QueueStatusBadge
                        status={data.nextPatient.status}
                        size="sm"
                      />
                    )}
                  </div>
                  {data.nextPatient ? (
                    <div className="mt-4">
                      <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-lg font-bold text-white shadow-sm">
                            #{data.nextPatient.tokenNumber}
                          </span>
                          <div>
                            <p className="text-base font-semibold text-slate-950">
                              {data.nextPatient.patientName || "Patient"}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600">
                              {formatQueueClockTime(data.nextPatient.startTime)}
                              {data.nextPatient.endTime
                                ? ` – ${formatQueueClockTime(data.nextPatient.endTime)}`
                                : ""}
                              {data.nextPatient.mode
                                ? ` · ${data.nextPatient.mode}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4">
                        <Button
                          type="button"
                          onClick={() => handleStart(data.nextPatient!)}
                          disabled={!canStartNew}
                        >
                          <Stethoscope
                            className="mr-1.5 h-4 w-4"
                            aria-hidden="true"
                          />
                          Start consultation
                        </Button>
                        {!canStartNew && (
                          <p className="mt-2 text-xs text-slate-500">
                            {data.isPaused
                              ? "Resume the queue before starting a consultation."
                              : data.currentServing
                                ? "Complete or skip the current consultation first."
                                : "Please wait for the current action to finish."}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
                      <UsersRound
                        className="mx-auto h-6 w-6 text-slate-400"
                        aria-hidden="true"
                      />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        No waiting patients
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        New confirmed appointments will appear here with the
                        next token.
                      </p>
                    </div>
                  )}
                </section>
              </div>

              <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-950">
                      Waiting queue
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      All waiting patients in token order. Only one patient can
                      be in consultation at a time.
                    </p>
                  </div>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-200">
                    {waiting.length} waiting
                  </span>
                </div>

                {waiting.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center text-sm text-slate-500">
                    No patients are waiting in this queue right now.
                  </div>
                ) : (
                  <ol className="mt-4 space-y-3">
                    {waiting.map((entry, index) => (
                      <PatientRow
                        key={entry.entryId}
                        entry={entry}
                        isNext={index === 0}
                        canStart={canStartNew}
                        busy={busy}
                        onStart={handleStart}
                        onSkip={(selected) =>
                          setConfirmAction({ type: "skip", entry: selected })
                        }
                      />
                    ))}
                  </ol>
                )}
              </section>

              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <QueueHistoryList
                  title="Completed consultations"
                  entries={data.completed}
                  emptyMessage="No consultations completed yet for this date."
                  tone="completed"
                />
                <QueueHistoryList
                  title="Cancelled or skipped"
                  entries={data.cancelled}
                  emptyMessage="No cancelled or skipped entries for this date."
                  tone="cancelled"
                />
              </div>
            </>
          )}
        </>
      ) : null}

      {refreshing && data && (
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Checking for queue updates…
        </div>
      )}

      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="queue-confirm-title"
          aria-describedby="queue-confirm-description"
          onClick={(event) => {
            if (event.target === event.currentTarget && !busy) {
              setConfirmAction(null);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  confirmAction.type === "complete"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700",
                )}
              >
                {confirmAction.type === "complete" ? (
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <SkipForward className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div>
                <h2
                  id="queue-confirm-title"
                  className="text-base font-semibold text-slate-950"
                >
                  {confirmAction.type === "complete"
                    ? "Complete this consultation?"
                    : "Skip this patient?"}
                </h2>
                <p
                  id="queue-confirm-description"
                  className="mt-1.5 text-sm text-slate-600"
                >
                  Token #{confirmAction.entry.tokenNumber} —{" "}
                  {confirmAction.entry.patientName || "Patient"}.{" "}
                  {confirmAction.type === "complete"
                    ? "Completing the consultation marks it as finished, releases the consultation slot, and advances the queue."
                    : "Skipping removes the patient from the waiting queue and cancels this appointment. This cannot be undone."}
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmAction(null)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant={confirmAction.type === "skip" ? "destructive" : "default"}
                onClick={handleConfirmAction}
                disabled={busy}
              >
                {busy && (
                  <Loader2
                    className="mr-1.5 h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                {confirmAction.type === "complete"
                  ? "Confirm complete"
                  : "Confirm skip"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardPage>
  );
}
