"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Star } from "lucide-react";
import { authClient } from "@/lib/auth-client";

interface DoctorRatingInputProps {
  doctorId: string;
  doctorName: string;
  rating: number;
  reviewCount: number;
}

interface RatingResult {
  rating: number;
  reviewCount: number;
  yourRating: number;
}

interface RatingEnvelope {
  success: true;
  message?: string;
  data: RatingResult;
}

function isRatingEnvelope(value: unknown): value is RatingEnvelope {
  if (!value || typeof value !== "object") {
    return false;
  }

  const envelope = value as Record<string, unknown>;
  if (
    envelope.success !== true ||
    !envelope.data ||
    typeof envelope.data !== "object"
  ) {
    return false;
  }

  const data = envelope.data as Record<string, unknown>;
  return (
    typeof data.rating === "number" &&
    Number.isFinite(data.rating) &&
    typeof data.reviewCount === "number" &&
    Number.isInteger(data.reviewCount) &&
    typeof data.yourRating === "number" &&
    Number.isInteger(data.yourRating)
  );
}

export function DoctorRatingInput({
  doctorId,
  doctorName,
  rating,
  reviewCount,
}: DoctorRatingInputProps) {
  const pathname = usePathname();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userRole = (session?.user as { role?: string | null } | undefined)
    ?.role;
  const isPatient = userRole === "patient";

  const [averageRating, setAverageRating] = useState(rating);
  const [totalReviews, setTotalReviews] = useState(reviewCount);
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [isSelectionSubmitted, setIsSelectionSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "error" | "success";
    message: string;
  } | null>(null);
  const filledStars =
    selectedRating ??
    Math.round(Math.min(5, Math.max(0, averageRating)));
  const canRate = !sessionPending && isPatient;
  const isGuest = !sessionPending && !session;
  const redirect =
    pathname && pathname !== "/"
      ? `?redirect=${encodeURIComponent(pathname)}`
      : "";

  const selectRating = (value: number) => {
    if (isSaving) {
      return;
    }
    setSelectedRating(value);
    setIsSelectionSubmitted(false);
    setFeedback(null);
  };

  const submitRating = async () => {
    if (
      !isPatient ||
      isSaving ||
      selectedRating === null ||
      isSelectionSubmitted
    ) {
      return;
    }

    setFeedback(null);
    setIsSaving(true);

    try {
      const response = await fetch(
        `/api/v1/doctors/${encodeURIComponent(doctorId)}/ratings`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ rating: selectedRating }),
        },
      );
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok || !isRatingEnvelope(payload)) {
        const message =
          payload &&
          typeof payload === "object" &&
          "message" in payload &&
          typeof payload.message === "string"
            ? payload.message
            : "Could not save your rating. Please try again.";
        throw new Error(message);
      }

      setAverageRating(payload.data.rating);
      setTotalReviews(payload.data.reviewCount);
      setIsSelectionSubmitted(true);
      setFeedback({
        kind: "success",
        message: `Your ${payload.data.yourRating}-star rating was saved.`,
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error && error.message.trim()
            ? error.message
            : "Could not save your rating. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col items-start gap-1">
      {canRate ? (
        <div
          role="group"
          aria-label={`Rate ${doctorName}`}
          className="flex items-center gap-1"
        >
          {Array.from({ length: 5 }, (_, index) => {
            const value = index + 1;
            return (
              <button
                key={value}
                type="button"
                aria-label={`Rate ${doctorName} ${value} out of 5 stars`}
                aria-pressed={selectedRating === value}
                disabled={isSaving}
                onClick={() => selectRating(value)}
                className="rounded-sm transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-wait disabled:opacity-60"
              >
                <Star
                  className={
                    value <= filledStars
                      ? "size-4 fill-amber-400 text-amber-400"
                      : "size-4 text-slate-300"
                  }
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      ) : (
        <div
          role="img"
          aria-label={`${averageRating > 0 ? averageRating.toFixed(1) : "0"} out of 5 stars`}
          className="flex items-center gap-1"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <Star
              key={index}
              className={
                index < filledStars
                  ? "size-4 fill-amber-400 text-amber-400"
                  : "size-4 text-slate-300"
              }
              aria-hidden="true"
            />
          ))}
        </div>
      )}
      {canRate && selectedRating !== null && (
        <button
          type="button"
          onClick={() => void submitRating()}
          disabled={isSaving || isSelectionSubmitted}
          className="inline-flex h-8 items-center justify-center rounded-md bg-teal-600 px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving
            ? "Submitting…"
            : isSelectionSubmitted
              ? "Rating submitted"
              : "Submit rating"}
        </button>
      )}
      <a
        href="#doctor-overview"
        className="text-sm font-medium text-teal-700 underline underline-offset-4 hover:text-teal-800"
      >
        {averageRating > 0
          ? `Rating: ${averageRating.toFixed(1)}/5`
          : "Rating: New (0/5)"}
        {totalReviews > 0
          ? ` (${totalReviews} review${totalReviews === 1 ? "" : "s"})`
          : ""}
      </a>
      {isGuest && (
        <Link
          href={`/signin${redirect}`}
          className="text-xs font-medium text-teal-700 underline underline-offset-4 hover:text-teal-800"
        >
          Sign in as a patient to rate {doctorName}
        </Link>
      )}
      {!sessionPending && session && !isPatient && (
        <p className="text-xs text-slate-500">
          Only patient accounts can rate specialists.
        </p>
      )}
      {feedback && (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          className={
            feedback.kind === "error"
              ? "text-xs text-red-700"
              : "text-xs text-emerald-700"
          }
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}
