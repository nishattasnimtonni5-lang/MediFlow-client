export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const BLOOD_DONOR_AVAILABILITY_STATUSES = [
  "Available",
  "Unavailable",
] as const;

export type BloodDonorAvailabilityStatus =
  (typeof BLOOD_DONOR_AVAILABILITY_STATUSES)[number];

export interface BloodDonorProfile {
  _id: string;
  bloodGroup: BloodGroup;
  district: string;
  cityArea: string;
  contactNumber: string;
  availabilityStatus: BloodDonorAvailabilityStatus;
  isActive: boolean;
  consentGiven: boolean;
  consentAcceptedAt: string;
  optedOutAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BloodDonorSearchDonor {
  _id: string;
  bloodGroup: BloodGroup;
  district: string;
  cityArea: string;
  availabilityStatus: "Available";
  contactNumber: string;
}

export interface BloodDonorPagination {
  page: number;
  limit: number;
  skip: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface BloodDonorSearchResult {
  donors: BloodDonorSearchDonor[];
  pagination: BloodDonorPagination;
}

export interface BloodDonorSearchFilters {
  bloodGroup: "" | BloodGroup;
  district: string;
  cityArea: string;
  availabilityStatus: "" | BloodDonorAvailabilityStatus;
}

export interface BloodDonorRegistrationPayload {
  bloodGroup: BloodGroup;
  district: string;
  cityArea: string;
  contactNumber: string;
  availabilityStatus: BloodDonorAvailabilityStatus;
  consentGiven: boolean;
}

export interface BloodDonorUpdatePayload {
  bloodGroup: BloodGroup;
  district: string;
  cityArea: string;
  contactNumber: string;
  availabilityStatus: BloodDonorAvailabilityStatus;
}

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

export class BloodDonorApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BloodDonorApiError";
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
    throw new BloodDonorApiError(
      "Unable to reach the care server. Check your connection and try again.",
      0,
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | null;

  if (!response.ok || !payload?.success) {
    const message =
      typeof payload?.message === "string" && payload.message.trim()
        ? payload.message.trim()
        : "Something went wrong. Please try again.";
    if (response.status === 401) {
      throw new BloodDonorApiError(
        "Your session has expired. Please sign in again.",
        401,
      );
    }
    throw new BloodDonorApiError(message, response.status);
  }

  return payload.data as T;
}

export async function fetchMyBloodDonorProfile(
  signal?: AbortSignal,
): Promise<BloodDonorProfile | null> {
  const data = await requestApi<BloodDonorProfile | null>(
    "/api/v1/blood-donors/me",
    { signal },
  );

  return data ?? null;
}

export async function searchBloodDonors(
  filters: BloodDonorSearchFilters,
  page: number,
  limit = 12,
  signal?: AbortSignal,
): Promise<BloodDonorSearchResult> {
  const params = new URLSearchParams();
  if (filters.bloodGroup) {
    params.set("bloodGroup", filters.bloodGroup);
  }
  if (filters.district.trim()) {
    params.set("district", filters.district.trim());
  }
  if (filters.cityArea.trim()) {
    params.set("cityArea", filters.cityArea.trim());
  }
  if (filters.availabilityStatus) {
    params.set("availabilityStatus", filters.availabilityStatus);
  }
  params.set("page", String(page));
  params.set("limit", String(limit));

  const data = await requestApi<BloodDonorSearchResult>(
    `/api/v1/blood-donors/search?${params.toString()}`,
    { signal },
  );

  if (
    !data ||
    !Array.isArray(data.donors) ||
    !data.pagination ||
    typeof data.pagination.page !== "number"
  ) {
    throw new BloodDonorApiError(
      "The server returned an invalid donor search response.",
      500,
    );
  }

  return data;
}

export async function registerBloodDonor(
  payload: BloodDonorRegistrationPayload,
): Promise<BloodDonorProfile> {
  return requestApi<BloodDonorProfile>("/api/v1/blood-donors/me", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateMyBloodDonorProfile(
  payload: BloodDonorUpdatePayload,
): Promise<BloodDonorProfile> {
  return requestApi<BloodDonorProfile>("/api/v1/blood-donors/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deactivateMyBloodDonorProfile(): Promise<BloodDonorProfile> {
  return requestApi<BloodDonorProfile>("/api/v1/blood-donors/me", {
    method: "DELETE",
  });
}
