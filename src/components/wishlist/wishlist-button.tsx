"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Loader2 } from "lucide-react";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { cn } from "@/lib/utils";

const ICON_CLASSES =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white/95 text-slate-600 shadow-xs backdrop-blur transition-colors hover:border-teal-300 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-70";

const BUTTON_CLASSES =
  "inline-flex h-11 items-center justify-center gap-2 rounded-md border border-teal-200 bg-white px-5 text-sm font-semibold text-teal-800 shadow-xs transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-70";

export function WishlistButton({
  doctorId,
  doctorName,
  variant = "icon",
  className,
}: {
  doctorId: string;
  doctorName?: string | null;
  variant?: "icon" | "button";
  className?: string;
}) {
  const pathname = usePathname();
  const {
    isPatient,
    sessionPending,
    savedDoctorIds,
    pendingDoctorIds,
    toggleSaved,
  } = useWishlist();
  const [feedback, setFeedback] = useState<string | null>(null);
  const saved = savedDoctorIds.has(doctorId);
  const pending = pendingDoctorIds.has(doctorId);
  const name = doctorName?.trim() || "this specialist";
  const label = saved
    ? `Remove ${name} from saved specialists`
    : `Save ${name} to saved specialists`;

  if (sessionPending) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          variant === "button" ? BUTTON_CLASSES : ICON_CLASSES,
          "opacity-60",
          className,
        )}
      >
        <span className="size-4 rounded-full bg-slate-200" />
      </span>
    );
  }

  if (!isPatient) {
    const redirect =
      pathname && pathname !== "/"
        ? `?redirect=${encodeURIComponent(pathname)}`
        : "";

    return (
      <Link
        href={`/signin${redirect}`}
        aria-label={`Sign in to save ${name}`}
        title="Sign in as a patient to save specialists"
        className={cn(
          variant === "button" ? BUTTON_CLASSES : ICON_CLASSES,
          className,
        )}
      >
        <Bookmark className="size-4" aria-hidden="true" />
        {variant === "button" && <span>Save specialist</span>}
      </Link>
    );
  }

  async function handleToggle() {
    if (pending) {
      return;
    }
    setFeedback(null);
    try {
      await toggleSaved(doctorId);
    } catch (toggleError) {
      setFeedback(
        toggleError instanceof Error
          ? toggleError.message
          : "Could not update saved specialists.",
      );
    }
  }

  if (variant === "button") {
    return (
      <span className="inline-flex flex-col items-start gap-1">
        <button
          type="button"
          onClick={() => void handleToggle()}
          disabled={pending}
          aria-pressed={saved}
          aria-label={label}
          title={label}
          className={cn(
            BUTTON_CLASSES,
            saved &&
              "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
            className,
          )}
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Bookmark
              className={cn("size-4", saved && "fill-current")}
              aria-hidden="true"
            />
          )}
          <span>{saved ? "Saved" : "Save specialist"}</span>
        </button>
        {feedback && (
          <span role="alert" className="text-xs font-medium text-red-600">
            {feedback}
          </span>
        )}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void handleToggle()}
      disabled={pending}
      aria-pressed={saved}
      aria-label={label}
      title={feedback ?? label}
      className={cn(
        ICON_CLASSES,
        saved
          ? "border-teal-200 bg-teal-600 text-white hover:border-teal-300 hover:bg-teal-700 hover:text-white"
          : null,
        className,
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Bookmark
          className={cn("size-4", saved && "fill-current")}
          aria-hidden="true"
        />
      )}
      {feedback && (
        <span role="alert" className="sr-only">
          {feedback}
        </span>
      )}
    </button>
  );
}
