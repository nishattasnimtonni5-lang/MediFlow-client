import type { PublicDoctor } from "@/lib/doctors";

export interface SavedSpecialistEntry {
  _id: string;
  doctorId: string;
  savedAt: string;
  doctor: PublicDoctor;
}

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

async function readErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const payload = (await response.json().catch(() => null)) as
    | { message?: unknown }
    | null;
  const message =
    typeof payload?.message === "string" && payload.message.trim()
      ? payload.message.trim()
      : fallback;

  if (response.status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (response.status === 403) {
    return message || "Patient access required.";
  }

  return message;
}

export async function fetchSavedSpecialists(
  signal?: AbortSignal,
): Promise<SavedSpecialistEntry[]> {
  let response: Response;
  try {
    response = await fetch("/api/v1/wishlist", {
      credentials: "include",
      cache: "no-store",
      signal,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new Error(
      "Unable to reach the care server. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, "Unable to load saved specialists."),
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<SavedSpecialistEntry[]>
    | null;

  if (!payload?.success || !Array.isArray(payload.data)) {
    throw new Error("Unable to load saved specialists.");
  }

  return payload.data.filter(
    (entry): entry is SavedSpecialistEntry =>
      Boolean(entry) &&
      typeof entry._id === "string" &&
      typeof entry.doctorId === "string" &&
      Boolean(entry.doctor),
  );
}

export async function saveSpecialist(
  doctorId: string,
): Promise<SavedSpecialistEntry> {
  let response: Response;
  try {
    response = await fetch("/api/v1/wishlist", {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ doctorId }),
    });
  } catch {
    throw new Error(
      "Unable to reach the care server. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, "Unable to save this specialist."),
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<SavedSpecialistEntry>
    | null;

  if (
    !payload?.success ||
    !payload.data ||
    typeof payload.data.doctorId !== "string" ||
    !payload.data.doctor
  ) {
    throw new Error("The server returned an invalid saved specialist.");
  }

  return payload.data;
}

export async function removeSavedSpecialist(doctorId: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(
      `/api/v1/wishlist/${encodeURIComponent(doctorId)}`,
      {
        method: "DELETE",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      },
    );
  } catch {
    throw new Error(
      "Unable to reach the care server. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, "Unable to remove this specialist."),
    );
  }
}
