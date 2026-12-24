export type NotificationKind =
  | "appointment"
  | "queue"
  | "payment"
  | "verification"
  | "system";

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  href: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationFeed {
  items: NotificationItem[];
  unreadCount: number;
  generatedAt: string;
}

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

export class NotificationApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "NotificationApiError";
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
    throw new NotificationApiError(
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
        : "Unable to load notifications.");

    throw new NotificationApiError(message, response.status);
  }

  if (payload?.data === undefined) {
    throw new NotificationApiError(
      "The server returned an empty notification response.",
      response.status,
    );
  }

  return payload.data;
}

export function fetchNotifications(
  signal?: AbortSignal,
): Promise<NotificationFeed> {
  return requestApi<NotificationFeed>("/api/v1/notifications", {
    method: "GET",
    signal,
  });
}

export function markNotificationsRead(): Promise<{ unreadCount: number }> {
  return requestApi<{ unreadCount: number }>("/api/v1/notifications/read", {
    method: "POST",
  });
}
