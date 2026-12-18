export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface ErrorState {
  status: number;
  message: string;
}

export class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

export const APPOINTMENT_STATUSES = [
  "Pending",
  "Confirmed",
  "In-Progress",
  "Completed",
  "Cancelled",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export type AppointmentMode = "In-Person" | "Online";
export type AppointmentAttendance = "Pending" | "Present" | "Absent";

export interface AdminDoctor {
  _id: string;
  doctorId: string;
  email: string;
  userId: string;
  name: string;
  specialization: string;
  qualification: string;
  experienceYears: number;
  hospital: string;
  consultationFee: number;
  profileImage?: string | null;
  bio?: string | null;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  isFeatured: boolean;
  isClaimed: boolean;
  isSuspended: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface LinkedUserAccount {
  _id: string;
  name: string;
  email: string;
  role: string;
  emailVerified: boolean;
  isSuspended: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminDoctorDetail extends AdminDoctor {
  account: LinkedUserAccount | null;
}

export interface AdminPatient {
  _id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: "patient";
  image: string | null;
  isSuspended: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminAppointmentDoctorSummary {
  _id: string;
  doctorId: string;
  name: string;
  specialization: string;
  hospital: string;
  isVerified: boolean;
  isSuspended: boolean;
}

export interface AdminAppointmentPatientSummary {
  _id: string;
  name: string;
  email: string;
}

export interface AdminAppointment {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: AppointmentMode;
  status: AppointmentStatus;
  attendance: AppointmentAttendance;
  attendanceMarkedAt?: string;
  cancelledAt?: string;
  doctorId: string;
  slot?: string | null;
  createdAt?: string;
  updatedAt?: string;
  doctor: AdminAppointmentDoctorSummary | null;
  patient: AdminAppointmentPatientSummary | null;
}

export interface AdminSpecializationStat {
  specialization: string;
  doctorCount: number;
  appointmentCount: number;
}

export interface AdminAnalyticsDailyStat {
  date: string;
  total: number;
}

export interface AdminAnalyticsWeeklyStat {
  year: number;
  week: number;
  total: number;
}

export interface AdminAnalyticsMonthlyStat {
  month: string;
  total: number;
}

export interface AdminAnalyticsResponse {
  generatedAt: string;
  patients: {
    totalRegistered: number;
  };
  doctors: {
    totalRegistered: number;
    verified: number;
    suspended: number;
  };
  appointments: {
    total: number;
    byStatus: Record<AppointmentStatus, number>;
    potentialRevenue: {
      amount: number;
      label: string;
      isActualCollectedPayments: false;
    };
  };
  popularSpecializations: AdminSpecializationStat[];
  appointmentStatistics: {
    daily: AdminAnalyticsDailyStat[];
    weekly: AdminAnalyticsWeeklyStat[];
    monthly: AdminAnalyticsMonthlyStat[];
  };
}

export interface DoctorQueryFilters {
  search?: string;
  isVerified?: boolean;
  isSuspended?: boolean;
}

export interface PatientQueryFilters {
  search?: string;
  isSuspended?: boolean;
}

export interface AppointmentQueryFilters {
  date?: string;
  status?: AppointmentStatus;
}

function assertEntity<T extends { _id?: unknown }>(
  data: T | undefined,
  message: string,
): T {
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    typeof data._id !== "string"
  ) {
    throw new ApiRequestError(message, 500);
  }

  return data;
}

export function toErrorState(
  error: unknown,
  sessionExpiredMessage: string,
): ErrorState {
  if (error instanceof ApiRequestError) {
    if (error.status === 401) {
      return { status: 401, message: sessionExpiredMessage };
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

export function getListErrorTitle(
  error: ErrorState,
  fallback: string,
): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Admin access required";
  }

  if (error.status === 400) {
    return "Invalid filter";
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return fallback;
}

export function getMutationErrorTitle(
  error: ErrorState,
  fallback: string,
  notFoundTitle: string,
): string {
  if (error.status === 401) {
    return "Session expired";
  }

  if (error.status === 403) {
    return "Admin access required";
  }

  if (error.status === 400) {
    return "Invalid request";
  }

  if (error.status === 404) {
    return notFoundTitle;
  }

  if (error.status === 0) {
    return "Connection problem";
  }

  return fallback;
}

export async function requestApi<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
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

function buildQuery(params: URLSearchParams): string {
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function fetchAdminDoctors(
  filters: DoctorQueryFilters = {},
): Promise<AdminDoctor[]> {
  const params = new URLSearchParams();
  const search = filters.search?.trim();

  if (search) {
    params.set("search", search);
  }

  if (filters.isVerified !== undefined) {
    params.set("isVerified", String(filters.isVerified));
  }

  if (filters.isSuspended !== undefined) {
    params.set("isSuspended", String(filters.isSuspended));
  }

  const data = await requestApi<AdminDoctor[]>(
    `/api/v1/admin/doctors${buildQuery(params)}`,
  );

  return Array.isArray(data) ? data : [];
}

export async function fetchAdminDoctorById(
  doctorId: string,
): Promise<AdminDoctorDetail> {
  const data = await requestApi<AdminDoctorDetail>(
    `/api/v1/admin/doctors/${encodeURIComponent(doctorId)}`,
  );

  return assertEntity(
    data,
    "The server returned an invalid doctor detail response.",
  );
}

export async function updateAdminDoctorVerification(
  doctorId: string,
  isVerified: boolean,
): Promise<AdminDoctor> {
  const data = await requestApi<AdminDoctor>(
    `/api/v1/admin/doctors/${encodeURIComponent(doctorId)}/verification`,
    {
      method: "PATCH",
      body: JSON.stringify({ isVerified }),
    },
  );

  return assertEntity(
    data,
    "The server returned an invalid doctor response.",
  );
}

export async function updateAdminDoctorSuspension(
  doctorId: string,
  isSuspended: boolean,
): Promise<AdminDoctor> {
  const data = await requestApi<AdminDoctor>(
    `/api/v1/admin/doctors/${encodeURIComponent(doctorId)}/suspension`,
    {
      method: "PATCH",
      body: JSON.stringify({ isSuspended }),
    },
  );

  return assertEntity(
    data,
    "The server returned an invalid doctor response.",
  );
}

export async function fetchAdminPatients(
  filters: PatientQueryFilters = {},
): Promise<AdminPatient[]> {
  const params = new URLSearchParams();
  const search = filters.search?.trim();

  if (search) {
    params.set("search", search);
  }

  if (filters.isSuspended !== undefined) {
    params.set("isSuspended", String(filters.isSuspended));
  }

  const data = await requestApi<AdminPatient[]>(
    `/api/v1/admin/patients${buildQuery(params)}`,
  );

  return Array.isArray(data) ? data : [];
}

export async function fetchAdminPatientById(
  patientId: string,
): Promise<AdminPatient> {
  const data = await requestApi<AdminPatient>(
    `/api/v1/admin/patients/${encodeURIComponent(patientId)}`,
  );

  return assertEntity(
    data,
    "The server returned an invalid patient response.",
  );
}

export async function updateAdminPatientSuspension(
  patientId: string,
  isSuspended: boolean,
): Promise<AdminPatient> {
  const data = await requestApi<AdminPatient>(
    `/api/v1/admin/patients/${encodeURIComponent(patientId)}/suspension`,
    {
      method: "PATCH",
      body: JSON.stringify({ isSuspended }),
    },
  );

  return assertEntity(
    data,
    "The server returned an invalid patient response.",
  );
}

export async function fetchAdminAppointments(
  filters: AppointmentQueryFilters = {},
): Promise<AdminAppointment[]> {
  const params = new URLSearchParams();

  if (filters.date) {
    params.set("date", filters.date);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  const data = await requestApi<AdminAppointment[]>(
    `/api/v1/admin/appointments${buildQuery(params)}`,
  );

  return Array.isArray(data) ? data : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toFiniteNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function toStringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function fetchAdminAnalytics(): Promise<AdminAnalyticsResponse> {
  const data = await requestApi<unknown>("/api/v1/admin/analytics");

  if (!isRecord(data)) {
    throw new ApiRequestError(
      "The server returned an invalid analytics response.",
      500,
    );
  }

  const patients = isRecord(data.patients) ? data.patients : null;
  const doctors = isRecord(data.doctors) ? data.doctors : null;
  const appointments = isRecord(data.appointments) ? data.appointments : null;
  const potentialRevenue =
    appointments && isRecord(appointments.potentialRevenue)
      ? appointments.potentialRevenue
      : null;

  if (!patients || !doctors || !appointments || !potentialRevenue) {
    throw new ApiRequestError(
      "The server returned an invalid analytics response.",
      500,
    );
  }

  const rawByStatus = isRecord(appointments.byStatus)
    ? appointments.byStatus
    : {};

  const byStatus = APPOINTMENT_STATUSES.reduce(
    (counts, status) => {
      counts[status] = toFiniteNumber(rawByStatus[status]);
      return counts;
    },
    {} as Record<AppointmentStatus, number>,
  );

  const statistics = isRecord(data.appointmentStatistics)
    ? data.appointmentStatistics
    : {};

  const daily = Array.isArray(statistics.daily)
    ? statistics.daily
        .filter(
          (row): row is Record<string, unknown> => isRecord(row),
        )
        .map((row) => ({
          date: toStringValue(row.date),
          total: toFiniteNumber(row.total),
        }))
        .filter((row) => row.date.length > 0)
    : [];

  const weekly = Array.isArray(statistics.weekly)
    ? statistics.weekly
        .filter(
          (row): row is Record<string, unknown> => isRecord(row),
        )
        .map((row) => ({
          year: toFiniteNumber(row.year),
          week: toFiniteNumber(row.week),
          total: toFiniteNumber(row.total),
        }))
    : [];

  const monthly = Array.isArray(statistics.monthly)
    ? statistics.monthly
        .filter(
          (row): row is Record<string, unknown> => isRecord(row),
        )
        .map((row) => ({
          month: toStringValue(row.month),
          total: toFiniteNumber(row.total),
        }))
        .filter((row) => row.month.length > 0)
    : [];

  const popularSpecializations = Array.isArray(data.popularSpecializations)
    ? data.popularSpecializations
        .filter(
          (row): row is Record<string, unknown> => isRecord(row),
        )
        .map((row) => ({
          specialization: toStringValue(row.specialization),
          doctorCount: toFiniteNumber(row.doctorCount),
          appointmentCount: toFiniteNumber(row.appointmentCount),
        }))
        .filter((row) => row.specialization.length > 0)
    : [];

  return {
    generatedAt: toStringValue(data.generatedAt),
    patients: {
      totalRegistered: toFiniteNumber(patients.totalRegistered),
    },
    doctors: {
      totalRegistered: toFiniteNumber(doctors.totalRegistered),
      verified: toFiniteNumber(doctors.verified),
      suspended: toFiniteNumber(doctors.suspended),
    },
    appointments: {
      total: toFiniteNumber(appointments.total),
      byStatus,
      potentialRevenue: {
        amount: toFiniteNumber(potentialRevenue.amount),
        label: toStringValue(potentialRevenue.label),
        isActualCollectedPayments: false,
      },
    },
    popularSpecializations,
    appointmentStatistics: {
      daily,
      weekly,
      monthly,
    },
  };
}
