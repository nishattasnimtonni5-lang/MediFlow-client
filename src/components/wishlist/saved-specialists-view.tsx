"use client";

import Link from "next/link";
import {
  Bookmark,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { DoctorCard } from "@/components/doctors/DoctorCard";
import { useWishlist } from "@/components/wishlist/wishlist-provider";

export function SavedSpecialistsView() {
  const {
    isPatient,
    sessionPending,
    entries,
    hasLoaded,
    loading,
    error,
    refresh,
  } = useWishlist();

  const initialLoading = sessionPending || (isPatient && !hasLoaded);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
            Wishlist
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Saved Specialists
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Bookmark preferred specialists for quick booking. Your saved list is
            private to your patient account.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/specialists"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-teal-200 hover:bg-teal-50/60 hover:text-teal-800"
          >
            <Search className="size-4" aria-hidden="true" />
            Browse specialists
          </Link>
          {isPatient && (
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-teal-200 hover:bg-teal-50/60 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={loading ? "size-4 animate-spin" : "size-4"}
                aria-hidden="true"
              />
              Refresh
            </button>
          )}
        </div>
      </div>

      {initialLoading && (
        <div className="mt-8 flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-slate-600 shadow-xs">
          <Loader2
            className="size-5 animate-spin text-teal-600"
            aria-hidden="true"
          />
          <span className="ml-3 text-sm font-medium">
            Loading your saved specialists…
          </span>
        </div>
      )}

      {!sessionPending && !isPatient && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            Sign in as a patient to view saved specialists
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
            Saved specialists are stored privately against your patient account
            so you can quickly book them again later.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/signin?redirect=%2Fsaved-specialists"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
            >
              Sign in
            </Link>
            <Link
              href="/specialists"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Browse specialists
            </Link>
          </div>
        </div>
      )}

      {!sessionPending && isPatient && error && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-60"
          >
            Try again
          </button>
        </div>
      )}

      {!sessionPending &&
        isPatient &&
        !initialLoading &&
        !error &&
        entries.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            <Bookmark className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No saved specialists yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">
            Tap the bookmark icon on any specialist card or profile to save
            them here for quick booking.
          </p>
          <Link
            href="/specialists"
            className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
          >
            <Search className="size-4" aria-hidden="true" />
            Find specialists
          </Link>
        </div>
      )}

      {!sessionPending && isPatient && !initialLoading && entries.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry) => (
            <DoctorCard key={entry._id} doctor={entry.doctor} />
          ))}
        </div>
      )}
    </div>
  );
}
