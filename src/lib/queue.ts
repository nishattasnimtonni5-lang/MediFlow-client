export const QUEUE_STATUSES = [
  "Waiting",
  "Almost Your Turn",
  "In Consultation",
  "Completed",
  "Cancelled",
] as const;

export type QueueStatus = (typeof QUEUE_STATUSES)[number];

export interface QueueDoctorSummary {
  _id: string;
  doctorId: string;
  name: string;
  specialization: string;
  hospital: string;
  profileImage: string;
}

export interface PatientQueueItem {
  entryId: string;
  appointmentId: string;
  tokenNumber: number;
  currentServingToken: number | null;
  patientsAhead: number;
  estimatedWaitMinutes: number;
  status: QueueStatus;
  queuePosition: number | null;
  activeQueueLength: number;
  progressPercent: number;
  doctor: QueueDoctorSummary | null;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  mode: string;
  isPaused: boolean;
  averageConsultationMinutes: number;
  cancelledReason: string | null;
  lastUpdatedAt: string;
}

export interface PatientQueueListResponse {
  items: PatientQueueItem[];
  generatedAt: string;
  pollIntervalMs: number;
}

export interface QueueDoctorPatientView {
  entryId: string;
  appointmentId: string;
  tokenNumber: number;
  patientName: string;
  status: QueueStatus;
  startTime: string;
  endTime: string;
  mode: string;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelledReason: string | null;
}

export interface DoctorQueueResponse {
  date: string;
  isPaused: boolean;
  pausedAt: string | null;
  averageConsultationMinutes: number;
  currentServing: QueueDoctorPatientView | null;
  nextPatient: QueueDoctorPatientView | null;
  waiting: QueueDoctorPatientView[];
  completed: QueueDoctorPatientView[];
  cancelled: QueueDoctorPatientView[];
  stats: {
    total: number;
    waiting: number;
    completed: number;
    cancelled: number;
    servingToken: number | null;
  };
  lastUpdatedAt: string;
}

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

export class QueueApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "QueueApiError";
    this.status = status;
  }
}

async function requestApi<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new QueueApiError(
      "Unable to reach the MediFlow server. Check your connection and try again.",
      0,
    );
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    const message =
      payload?.message ||
      (response.status === 401
        ? "Your session has expired. Please sign in again."
        : response.status === 403
          ? "You do not have permission to access this queue."
          : "Unable to load queue information.");

    throw new QueueApiError(message, response.status);
  }

  if (payload?.data === undefined) {
    throw new QueueApiError("The server returned an empty queue response.", response.status);
  }

  return payload.data;
}

export function fetchMyQueues(signal?: AbortSignal): Promise<PatientQueueListResponse> {
  return requestApi<PatientQueueListResponse>("/api/v1/queue/me", {
    method: "GET",
    signal,
  });
}

export function fetchMyQueueForAppointment(
  appointmentId: string,
  signal?: AbortSignal,
): Promise<PatientQueueItem> {
  return requestApi<PatientQueueItem>(
    `/api/v1/queue/me/${encodeURIComponent(appointmentId)}`,
    { method: "GET", signal },
  );
}

export function fetchDoctorQueue(
  date: string,
  signal?: AbortSignal,
): Promise<DoctorQueueResponse> {
  return requestApi<DoctorQueueResponse>(
    `/api/v1/doctor/live-queue?date=${encodeURIComponent(date)}`,
    { method: "GET", signal },
  );
}

export function startDoctorConsultation(entryId: string): Promise<DoctorQueueResponse> {
  return requestApi<DoctorQueueResponse>(
    `/api/v1/doctor/live-queue/${encodeURIComponent(entryId)}/start`,
    { method: "POST" },
  );
}

export function completeDoctorConsultation(entryId: string): Promise<DoctorQueueResponse> {
  return requestApi<DoctorQueueResponse>(
    `/api/v1/doctor/live-queue/${encodeURIComponent(entryId)}/complete`,
    { method: "POST" },
  );
}

export function skipDoctorQueuePatient(entryId: string): Promise<DoctorQueueResponse> {
  return requestApi<DoctorQueueResponse>(
    `/api/v1/doctor/live-queue/${encodeURIComponent(entryId)}/skip`,
    { method: "POST" },
  );
}

export function pauseDoctorQueue(date: string): Promise<DoctorQueueResponse> {
  return requestApi<DoctorQueueResponse>(
    `/api/v1/doctor/live-queue/pause?date=${encodeURIComponent(date)}`,
    { method: "POST" },
  );
}

export function resumeDoctorQueue(date: string): Promise<DoctorQueueResponse> {
  return requestApi<DoctorQueueResponse>(
    `/api/v1/doctor/live-queue/resume?date=${encodeURIComponent(date)}`,
    { method: "POST" },
  );
}

export function updateDoctorQueueSettings(
  date: string,
  averageConsultationMinutes: number,
): Promise<DoctorQueueResponse> {
  return requestApi<DoctorQueueResponse>(
    `/api/v1/doctor/live-queue/settings?date=${encodeURIComponent(date)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ averageConsultationMinutes }),
    },
  );
}

export function formatLocalQueueDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatQueueDate(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }
  const parsed = new Date(`${date}T00:00:00`);
  if (!Number.isFinite(parsed.getTime())) {
    return date;
  }
  return parsed.toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatQueueTimestamp(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) {
    return "—";
  }
  return parsed.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatQueueClockTime(value: string | null | undefined): string {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return value || "—";
  }
  const [hours, minutes] = value.split(":").map(Number);
  const parsed = new Date();
  parsed.setHours(hours, minutes, 0, 0);
  return parsed.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatQueueStatusLabel(status: QueueStatus): string {
  return status === "Almost Your Turn" ? "Almost Your Turn" : status;
}
