"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HeartPulse,
  Loader2,
  Pencil,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { BloodDonorCard } from "@/components/blood-donors/BloodDonorCard";
import {
  BloodDonorFilters,
  EMPTY_DONOR_FILTERS,
} from "@/components/blood-donors/BloodDonorFilters";
import {
  BloodDonorForm,
  type BloodDonorFormValues,
} from "@/components/blood-donors/BloodDonorForm";
import {
  deactivateMyBloodDonorProfile,
  fetchMyBloodDonorProfile,
  registerBloodDonor,
  searchBloodDonors,
  updateMyBloodDonorProfile,
  type BloodDonorProfile,
  type BloodDonorSearchFilters,
  type BloodDonorSearchResult,
} from "@/lib/blood-donors";
import { cn } from "@/lib/utils";

const SEARCH_PAGE_SIZE = 12;

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim()
    ? error.message
    : fallback;
}

function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function hasAnyFilter(filters: BloodDonorSearchFilters): boolean {
  return Boolean(
    filters.bloodGroup ||
      filters.district.trim() ||
      filters.cityArea.trim() ||
      filters.availabilityStatus,
  );
}

function AvailabilityBadge({
  status,
}: {
  status: BloodDonorProfile["availabilityStatus"];
}) {
  const available = status === "Available";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
        available
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : "bg-slate-100 text-slate-600 ring-slate-200",
      )}
    >
      {available ? (
        <CheckCircle2 className="size-3.5" aria-hidden="true" />
      ) : (
        <Clock className="size-3.5" aria-hidden="true" />
      )}
      {status}
    </span>
  );
}

export function BloodDonorFinder() {
  const [filters, setFilters] = useState<BloodDonorSearchFilters>(
    EMPTY_DONOR_FILTERS,
  );
  const [appliedFilters, setAppliedFilters] = useState<BloodDonorSearchFilters>(
    EMPTY_DONOR_FILTERS,
  );
  const [page, setPage] = useState(1);
  const [searchResult, setSearchResult] =
    useState<BloodDonorSearchResult | null>(null);
  const [searchLoading, setSearchLoading] = useState(true);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchRefreshKey, setSearchRefreshKey] = useState(0);

  const [profile, setProfile] = useState<BloodDonorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);

  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmOptOut, setConfirmOptOut] = useState(false);
  const [isTogglingAvailability, setIsTogglingAvailability] = useState(false);
  const [isOptingOut, setIsOptingOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let refetching = false;

    searchBloodDonors(
      appliedFilters,
      page,
      SEARCH_PAGE_SIZE,
      controller.signal,
    )
      .then((data) => {
        if (controller.signal.aborted) {
          return;
        }

        if (
          data.pagination.totalPages > 0 &&
          page > data.pagination.totalPages
        ) {
          refetching = true;
          setSearchLoading(true);
          setPage(data.pagination.totalPages);
          return;
        }

        setSearchResult(data);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setSearchResult(null);
        setSearchError(
          getErrorMessage(
            error,
            "Unable to load blood donors. Please try again.",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted && !refetching) {
          setSearchLoading(false);
        }
      });

    return () => controller.abort();
  }, [appliedFilters, page, searchRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();

    fetchMyBloodDonorProfile(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setProfile(data);
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setProfileError(
          getErrorMessage(
            error,
            "Unable to load your donor profile. Please try again.",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setProfileLoading(false);
        }
      });

    return () => controller.abort();
  }, [profileRefreshKey]);

  const reloadSearchResults = () => {
    setSearchLoading(true);
    setSearchError(null);
    setSearchRefreshKey((value) => value + 1);
  };

  const handleRetryProfile = () => {
    setProfileLoading(true);
    setProfileError(null);
    setProfileRefreshKey((value) => value + 1);
  };

  const handlePageChange = (nextPage: number) => {
    setSearchLoading(true);
    setSearchError(null);
    setPage(nextPage);
  };

  const handleApplyFilters = () => {
    setSearchLoading(true);
    setSearchError(null);
    setAppliedFilters({
      ...filters,
      district: filters.district.trim(),
      cityArea: filters.cityArea.trim(),
    });
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchLoading(true);
    setSearchError(null);
    setFilters(EMPTY_DONOR_FILTERS);
    setAppliedFilters({ ...EMPTY_DONOR_FILTERS });
    setPage(1);
  };

  const handleRegister = async (values: BloodDonorFormValues) => {
    const isReactivation = Boolean(profile && !profile.isActive);
    setIsSubmitting(true);
    setMutationError(null);
    setNotice(null);

    try {
      const saved = await registerBloodDonor({
        bloodGroup: values.bloodGroup,
        district: values.district,
        cityArea: values.cityArea,
        contactNumber: values.contactNumber,
        availabilityStatus: values.availabilityStatus,
        consentGiven: values.consentGiven,
      });
      setProfile(saved);
      setIsEditing(false);
      setConfirmOptOut(false);
      setNotice(
        isReactivation
          ? "Your donor profile is active again. It can appear in searches while you are Available."
          : "You are registered as a blood donor. Your profile can appear in donor searches while you are Available.",
      );
      reloadSearchResults();
    } catch (error) {
      setMutationError(
        getErrorMessage(
          error,
          "Unable to save your blood donor profile. Please try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateProfile = async (values: BloodDonorFormValues) => {
    setIsSubmitting(true);
    setMutationError(null);
    setNotice(null);

    try {
      const saved = await updateMyBloodDonorProfile({
        bloodGroup: values.bloodGroup,
        district: values.district,
        cityArea: values.cityArea,
        contactNumber: values.contactNumber,
        availabilityStatus: values.availabilityStatus,
      });
      setProfile(saved);
      setIsEditing(false);
      setNotice("Your blood donor profile has been updated.");
      reloadSearchResults();
    } catch (error) {
      setMutationError(
        getErrorMessage(
          error,
          "Unable to update your blood donor profile. Please try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleAvailability = async () => {
    if (!profile) {
      return;
    }

    const nextStatus =
      profile.availabilityStatus === "Available"
        ? "Unavailable"
        : "Available";

    setIsTogglingAvailability(true);
    setMutationError(null);
    setNotice(null);
    setConfirmOptOut(false);

    try {
      const saved = await updateMyBloodDonorProfile({
        bloodGroup: profile.bloodGroup,
        district: profile.district,
        cityArea: profile.cityArea,
        contactNumber: profile.contactNumber,
        availabilityStatus: nextStatus,
      });
      setProfile(saved);
      setNotice(
        nextStatus === "Available"
          ? "You are marked Available and can appear in donor searches again."
          : "You are marked Unavailable. Your profile is hidden from donor searches until you switch back.",
      );
      reloadSearchResults();
    } catch (error) {
      setMutationError(
        getErrorMessage(
          error,
          "Unable to change your availability. Please try again.",
        ),
      );
    } finally {
      setIsTogglingAvailability(false);
    }
  };

  const handleOptOut = async () => {
    if (!profile) {
      return;
    }

    setIsOptingOut(true);
    setMutationError(null);
    setNotice(null);

    try {
      const saved = await deactivateMyBloodDonorProfile();
      setProfile(saved);
      setConfirmOptOut(false);
      setIsEditing(false);
      setNotice(
        "You have opted out. Your donor profile is hidden from all searches.",
      );
      reloadSearchResults();
    } catch (error) {
      setMutationError(
        getErrorMessage(error, "Unable to opt out right now. Please try again."),
      );
    } finally {
      setIsOptingOut(false);
    }
  };

  const searching = searchLoading;
  const appliedFilterCount = hasAnyFilter(appliedFilters);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {notice && (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>{notice}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <main className="min-w-0 space-y-5">
          <BloodDonorFilters
            value={filters}
            onChange={setFilters}
            onApply={handleApplyFilters}
            onReset={handleResetFilters}
            loading={searching}
          />

          <section aria-labelledby="donor-results-heading" aria-busy={searching}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-rose-700">
                  Donor search
                </p>
                <h2
                  id="donor-results-heading"
                  className="mt-1 text-xl font-semibold tracking-tight text-slate-950"
                >
                  Available blood donors
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {searching
                    ? "Updating matching donors..."
                    : searchResult
                      ? `${searchResult.pagination.total} matching donor${searchResult.pagination.total === 1 ? "" : "s"}`
                      : "Search results"}
                </p>
              </div>
              {!searching &&
                searchResult &&
                searchResult.pagination.totalPages > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                    <Users className="size-3.5 text-teal-600" aria-hidden="true" />
                    Page {searchResult.pagination.page} of{" "}
                    {searchResult.pagination.totalPages}
                  </span>
                )}
            </div>

            <div className="mt-4">
              {searching ? (
                <div role="status">
                  <span className="sr-only">Loading blood donors...</span>
                  <div
                    aria-hidden="true"
                    className="grid grid-cols-1 gap-4 md:grid-cols-2"
                  >
                    {Array.from({ length: 6 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-56 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80"
                      />
                    ))}
                  </div>
                </div>
              ) : searchError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-center"
                >
                  <AlertCircle
                    className="mx-auto size-8 text-red-600"
                    aria-hidden="true"
                  />
                  <h3 className="mt-2 text-sm font-semibold text-red-800">
                    Could not load blood donors
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-red-700">
                    {searchError}
                  </p>
                  <button
                    type="button"
                    onClick={reloadSearchResults}
                    className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-red-700 ring-1 ring-red-200 transition-colors hover:bg-red-100"
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Try again
                  </button>
                </div>
              ) : searchResult && searchResult.donors.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {searchResult.donors.map((donor) => (
                    <BloodDonorCard key={donor._id} donor={donor} />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                  <SearchX
                    className="mx-auto size-9 text-slate-400"
                    aria-hidden="true"
                  />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    No matching available donors
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
                    {appliedFilterCount
                      ? "No consented, currently available donors match these filters. Try a broader district or area, or choose another blood group."
                      : "There are no consented donors marked Available right now. Check back soon or register as a donor to help others."}
                  </p>
                  {appliedFilterCount && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </div>

            {!searching &&
              !searchError &&
              searchResult &&
              searchResult.pagination.totalPages > 1 && (
                <nav
                  aria-label="Blood donor search pagination"
                  className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() =>
                      handlePageChange(
                        Math.max(1, searchResult.pagination.page - 1),
                      )
                    }
                    disabled={!searchResult.pagination.hasPreviousPage}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                    Previous
                  </button>
                  <span className="text-xs font-semibold text-slate-600">
                    Page {searchResult.pagination.page} of{" "}
                    {searchResult.pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handlePageChange(searchResult.pagination.page + 1)
                    }
                    disabled={!searchResult.pagination.hasNextPage}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </nav>
              )}
          </section>
        </main>

        <aside aria-label="Your blood donor profile" className="space-y-4">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                <HeartPulse className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Your donor profile
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  Manage your blood donor listing, availability, and consent.
                </p>
              </div>
            </div>

            <div className="mt-4">
              {profileLoading ? (
                <div role="status" className="space-y-3">
                  <span className="sr-only">Loading your donor profile...</span>
                  <div
                    aria-hidden="true"
                    className="h-14 animate-pulse rounded-xl bg-slate-100"
                  />
                  <div
                    aria-hidden="true"
                    className="h-24 animate-pulse rounded-xl bg-slate-100"
                  />
                  <div
                    aria-hidden="true"
                    className="h-10 animate-pulse rounded-xl bg-slate-100"
                  />
                </div>
              ) : profileError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3.5"
                >
                  <p className="flex items-start gap-2 text-xs font-medium leading-relaxed text-red-700">
                    <AlertCircle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    {profileError}
                  </p>
                  <button
                    type="button"
                    onClick={handleRetryProfile}
                    className="mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-white px-3.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 transition-colors hover:bg-red-100"
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    Retry
                  </button>
                </div>
              ) : !profile ? (
                <BloodDonorForm
                  key="register-new"
                  mode="register"
                  initialProfile={null}
                  isSubmitting={isSubmitting}
                  serverError={mutationError}
                  onSubmit={handleRegister}
                />
              ) : !profile.isActive ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <Clock className="size-3.5" aria-hidden="true" />
                      Profile inactive
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      You opted out
                      {profile.optedOutAt
                        ? ` on ${formatDate(profile.optedOutAt)}`
                        : ""}
                      . Your contact details are hidden from searches.
                      Register again below with explicit consent to rejoin
                      donor search.
                    </p>
                  </div>
                  <BloodDonorForm
                    key={`reactivate-${profile.updatedAt}`}
                    mode="register"
                    initialProfile={profile}
                    isSubmitting={isSubmitting}
                    serverError={mutationError}
                    onSubmit={handleRegister}
                  />
                </div>
              ) : isEditing ? (
                <BloodDonorForm
                  key={`edit-${profile.updatedAt}`}
                  mode="edit"
                  initialProfile={profile}
                  isSubmitting={isSubmitting}
                  serverError={mutationError}
                  onSubmit={handleUpdateProfile}
                  onCancel={() => {
                    setIsEditing(false);
                    setMutationError(null);
                  }}
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-base font-bold text-rose-700 ring-1 ring-rose-200">
                        {profile.bloodGroup}
                      </span>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Blood group
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          Your active listing
                        </p>
                      </div>
                    </div>
                    <AvailabilityBadge status={profile.availabilityStatus} />
                  </div>

                  <dl className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        District
                      </dt>
                      <dd className="text-right font-medium text-slate-800">
                        {profile.district}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        City / Area
                      </dt>
                      <dd className="text-right font-medium text-slate-800">
                        {profile.cityArea}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Contact
                      </dt>
                      <dd className="text-right font-medium text-slate-800">
                        {profile.contactNumber}
                      </dd>
                    </div>
                  </dl>

                  <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
                    <ShieldCheck
                      className="mt-0.5 size-3.5 shrink-0 text-teal-600"
                      aria-hidden="true"
                    />
                    Consent on file
                    {profile.consentAcceptedAt
                      ? ` since ${formatDate(profile.consentAcceptedAt)}`
                      : ""}
                    . Only signed-in users can see your contact details.
                  </p>

                  {mutationError && (
                    <p
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium leading-relaxed text-red-700"
                    >
                      <AlertCircle
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      {mutationError}
                    </p>
                  )}

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleAvailability()}
                      disabled={
                        isTogglingAvailability ||
                        isOptingOut ||
                        isSubmitting
                      }
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isTogglingAvailability ? (
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <RefreshCw className="size-4" aria-hidden="true" />
                      )}
                      {profile.availabilityStatus === "Available"
                        ? "Mark as unavailable"
                        : "Mark as available"}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMutationError(null);
                          setNotice(null);
                          setConfirmOptOut(false);
                          setIsEditing(true);
                        }}
                        disabled={
                          isTogglingAvailability ||
                          isOptingOut ||
                          isSubmitting
                        }
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                        Edit profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMutationError(null);
                          setNotice(null);
                          setConfirmOptOut(true);
                        }}
                        disabled={
                          isTogglingAvailability ||
                          isOptingOut ||
                          isSubmitting
                        }
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                        Opt out
                      </button>
                    </div>
                  </div>

                  {confirmOptOut && (
                    <div
                      role="alertdialog"
                      aria-label="Confirm donor opt out"
                      className="rounded-xl border border-red-200 bg-red-50 p-3.5"
                    >
                      <p className="text-xs font-semibold text-red-800">
                        Opt out of blood donor search?
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-red-700">
                        Your profile will be hidden from all donor searches
                        immediately. You can register again later with fresh
                        consent.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleOptOut()}
                          disabled={isOptingOut}
                          className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isOptingOut && (
                            <Loader2
                              className="size-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          Yes, opt out
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmOptOut(false);
                            setMutationError(null);
                          }}
                          disabled={isOptingOut}
                          className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Keep profile
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-teal-100 bg-teal-50/60 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-teal-900">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Privacy by design
            </h2>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-teal-800">
              <li>
                Contact numbers are only returned to signed-in MediFlow
                accounts.
              </li>
              <li>
                Only active, consented donors marked Available appear in
                results.
              </li>
              <li>
                No exact home addresses, GPS tracking, or public donor
                directory are used.
              </li>
              <li>
                You can update your availability or opt out at any time from
                your profile card.
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
