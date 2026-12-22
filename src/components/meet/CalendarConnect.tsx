"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  CircleAlert,
  Loader2,
  RefreshCw,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

type ConnectState = "idle" | "loading" | "connected" | "error";

// ── Whitelisted error codes ────────────────────────────────────────────────
// Only these codes arrive from the backend callback. Any unknown value is
// mapped to a generic message so raw Google API errors never reach the UI.
const ERROR_MESSAGES: Record<string, string> = {
  missing_code: "The authorization code was missing. Please try again.",
  access_denied: "You declined Google Calendar access. Click Connect to try again.",
  authorization_failed:
    "Google Calendar authorization failed. Please try again.",
  invalid_state:
    "The authorization request expired or was already used. Please try again.",
  no_refresh_token:
    "Google did not return a refresh token. Revoke app access in your Google Account settings, then try again.",
  calendar_not_configured:
    "Google Calendar integration is not configured on this server.",
};

function safeErrorMessage(code: string | null): string {
  if (!code) return ERROR_MESSAGES.authorization_failed;
  return (
    ERROR_MESSAGES[code] ??
    ERROR_MESSAGES.authorization_failed
  );
}

/**
 * Shown inside the operator schedule page.
 * Checks connection status on mount, and lets the doctor initiate the
 * Google Calendar OAuth flow in a new tab.
 */
export function CalendarConnect({ className }: { className?: string }) {
  const [state, setState] = useState<ConnectState>("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const requestRef = useRef(0);
  const searchParams = useSearchParams();

  const checkStatus = useCallback(() => {
    const id = ++requestRef.current;
    setState("loading");
    setErrorMsg(null);

    fetch(`${API_BASE}/api/v1/meet/status`, {
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    })
      .then(async (res) => {
        if (id !== requestRef.current) return;
        const data = (await res.json().catch(() => null)) as
          | { success?: boolean; data?: { connected?: boolean; configured?: boolean }; message?: string }
          | null;
        if (res.ok && data?.success) {
          if (!data.data?.configured) {
            setState("error");
            setErrorMsg(ERROR_MESSAGES.calendar_not_configured);
          } else {
            setState(data.data.connected ? "connected" : "idle");
          }
        } else {
          setState("idle");
        }
      })
      .catch(() => {
        if (id !== requestRef.current) return;
        setState("idle");
      });
  }, []);

  useEffect(() => {
    checkStatus();
    return () => {
      requestRef.current += 1;
    };
  }, [checkStatus]);

  // Handle redirect back from Google — only trust whitelisted error codes
  useEffect(() => {
    const calendarConnected = searchParams.get("calendar_connected");
    const rawCode = searchParams.get("error");

    if (calendarConnected === "true") {
      setState("connected");
      setErrorMsg(null);
    } else if (calendarConnected === "false") {
      setState("error");
      // rawCode is a whitelisted code set by the backend; unknown values
      // are silently mapped to the generic message in safeErrorMessage.
      setErrorMsg(safeErrorMessage(rawCode));
    }
  }, [searchParams]);

  const handleConnect = async () => {
    setState("loading");
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/meet/connect`, {
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const data = (await res.json().catch(() => null)) as
        | { success?: boolean; data?: { url?: string }; message?: string }
        | null;
      if (res.ok && data?.success && data.data?.url) {
        window.open(data.data.url, "_blank", "noopener,noreferrer");
        setState("idle");
      } else {
        setState("error");
        // data.message is a backend-controlled message, not a raw Google error
        setErrorMsg(data?.message ?? safeErrorMessage("authorization_failed"));
      }
    } catch {
      setState("error");
      setErrorMsg("Could not reach the server. Check your connection and try again.");
    }
  };

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 text-sm shadow-xs",
        state === "connected"
          ? "border-emerald-200 bg-emerald-50/80 text-emerald-900"
          : state === "error"
            ? "border-red-200 bg-red-50/80 text-red-800"
            : "border-teal-200 bg-teal-50/60 text-slate-800",
        className,
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
          state === "connected"
            ? "bg-emerald-600 text-white"
            : state === "error"
              ? "bg-red-600 text-white"
              : "bg-teal-600 text-white",
        )}
      >
        {state === "loading" ? (
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        ) : state === "connected" ? (
          <CheckCircle2 className="size-5" aria-hidden="true" />
        ) : state === "error" ? (
          <CircleAlert className="size-5" aria-hidden="true" />
        ) : (
          <Video className="size-5" aria-hidden="true" />
        )}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold">
          {state === "connected"
            ? "Google Calendar connected"
            : state === "error"
              ? "Calendar connection failed"
              : "Connect Google Calendar"}
        </p>
        <p className="text-xs leading-relaxed opacity-85">
          {state === "connected"
            ? "Google Meet links will be automatically generated for all future Online appointments after payment."
            : state === "error"
              ? (errorMsg ?? safeErrorMessage("authorization_failed"))
              : "Connect once so MediFlow can auto-generate Google Meet video links when patients book Online appointments with you."}
        </p>

        <div className="mt-2 flex flex-wrap gap-2">
          {state !== "connected" && state !== "loading" && state !== "error" && (
            <button
              type="button"
              onClick={() => void handleConnect()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-teal-700"
            >
              <Video className="size-3.5" aria-hidden="true" />
              Connect Google Calendar
            </button>
          )}
          {state === "error" && errorMsg !== ERROR_MESSAGES.calendar_not_configured && (
            <button
              type="button"
              onClick={() => void handleConnect()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            >
              <Video className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
          {state !== "loading" && (
            <button
              type="button"
              onClick={checkStatus}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RefreshCw className="size-3" aria-hidden="true" />
              Refresh status
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
