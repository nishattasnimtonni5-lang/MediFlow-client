"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Filter,
  GraduationCap,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  UserCog,
  UserRound,
  UserX,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DashboardPage,
  MetricCard,
  PageHeading,
} from "@/components/dashboard/dashboard-ui";
import { cn } from "@/lib/utils";
import {
  ApiRequestError,
  fetchAdminDoctorById,
  fetchAdminDoctors,
  getListErrorTitle,
  getMutationErrorTitle,
  toErrorState,
  updateAdminDoctorSuspension,
  updateAdminDoctorVerification,
  type AdminDoctor,
  type AdminDoctorDetail,
  type DoctorQueryFilters,
  type ErrorState,
} from "@/lib/admin-api";
import {
  AdminListSkeleton,
  ConfirmPanel,
  DetailLoading,
  DetailSection,
  EmptyState,
  ErrorPanel,
  InfoTile,
  SuccessBanner,
  SuspensionBadge,
  VerificationBadge,
  formatDateTime,
  formatFee,
  getInitials,
} from "@/components/admin/admin-ui";

type DirectoryVariant = "management" | "verification";
type VerificationFilter = "" | "verified" | "unverified";
type SuspensionFilter = "" | "suspended" | "active";

interface DoctorFilters {
  search: string;
  verification: VerificationFilter;
  suspension: SuspensionFilter;
}

type MutationKind = "verification" | "suspension";

interface ConfirmAction {
  doctorId: string;
  kind: MutationKind;
  target: boolean;
}

interface PendingMutation {
  doctorId: string;
  kind: MutationKind;
  target: boolean;
}

interface MutationErrorState {
  doctorId: string;
  error: ErrorState;
}

function createInitialFilters(variant: DirectoryVariant): DoctorFilters {
  return {
    search: "",
    verification: variant === "verification" ? "unverified" : "",
    suspension: "",
  };
}

function toDoctorQuery(filters: DoctorFilters): DoctorQueryFilters {
  const query: DoctorQueryFilters = {};
  const search = filters.search.trim();

  if (search) {
    query.search = search;
  }

  if (filters.verification === "verified") {
    query.isVerified = true;
  } else if (filters.verification === "unverified") {
    query.isVerified = false;
  }

  if (filters.suspension === "suspended") {
    query.isSuspended = true;
  } else if (filters.suspension === "active") {
    query.isSuspended = false;
  }

  return query;
}

function getConfirmCopy(
  kind: MutationKind,
  target: boolean,
  isCurrentlyVerified: boolean,
): {
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  tone: "default" | "danger";
} {
  if (kind === "verification") {
    if (target) {
      return {
        title: "Approve this doctor's verification?",
        description:
          "The doctor listing will be marked as verified in the admin directory.",
        confirmLabel: "Approve verification",
        pendingLabel: "Approving...",
        tone: "default",
      };
    }

    return {
      title: isCurrentlyVerified
        ? "Revoke this doctor's verification?"
        : "Reject this doctor's verification?",
      description: isCurrentlyVerified
        ? "Verification will be removed and the doctor will no longer be marked as verified."
        : "The backend records rejection by keeping verification unset. No credential documents or rejection reasons are stored.",
      confirmLabel: isCurrentlyVerified
        ? "Revoke verification"
        : "Reject verification",
      pendingLabel: isCurrentlyVerified ? "Revoking..." : "Rejecting...",
      tone: "danger",
    };
  }

  if (target) {
    return {
      title: "Suspend this doctor account?",
      description:
        "The doctor and linked user account will be blocked from doctor endpoints until reactivated.",
      confirmLabel: "Suspend account",
      pendingLabel: "Suspending...",
      tone: "danger",
    };
  }

  return {
    title: "Reactivate this doctor account?",
    description:
      "The doctor and linked user account will regain access to doctor endpoints.",
    confirmLabel: "Reactivate account",
    pendingLabel: "Reactivating...",
    tone: "default",
  };
}

function getSuccessMessage(
  kind: MutationKind,
  target: boolean,
  wasVerified: boolean,
): string {
  if (kind === "verification") {
    if (target) {
      return "Doctor verification approved.";
    }

    return wasVerified
      ? "Doctor verification revoked."
      : "Doctor verification rejected. The doctor remains unverified.";
  }

  return target
    ? "Doctor account suspended."
    : "Doctor account reactivated.";
}

function getDoctorDetailErrorTitle(error: ErrorState): string {
  if (error.status === 404) {
    return "Doctor not found";
  }

  return getListErrorTitle(error, "Unable to load doctor details");
}

function getListDescription(
  count: number,
  filters: DoctorFilters,
  variant: DirectoryVariant,
): string {
  const label = `${count} ${count === 1 ? "doctor" : "doctors"}`;
  const qualifiers: string[] = [];

  if (filters.verification === "verified") {
    qualifiers.push("verified");
  } else if (filters.verification === "unverified") {
    qualifiers.push("pending verification");
  }

  if (filters.suspension === "suspended") {
    qualifiers.push("suspended");
  } else if (filters.suspension === "active") {
    qualifiers.push("active");
  }

  if (filters.search.trim()) {
    qualifiers.push(`matching "${filters.search.trim()}"`);
  }

  if (qualifiers.length === 0) {
    return variant === "verification"
      ? `${label} loaded from the verification directory.`
      : `${label} loaded from the doctor directory.`;
  }

  return `${label} matching the current filters (${qualifiers.join(", ")}).`;
}

interface DoctorCardProps {
  doctor: AdminDoctor;
  isExpanded: boolean;
  isLoadingDetail: boolean;
  detail: AdminDoctorDetail | null;
  detailError: ErrorState | null;
  confirmAction: ConfirmAction | null;
  pendingMutation: PendingMutation | null;
  actionsDisabled: boolean;
  mutationError: ErrorState | null;
  showSuspensionActions: boolean;
  onToggleDetails: () => void;
  onRetryDetails: () => void;
  onRequestAction: (kind: MutationKind, target: boolean) => void;
  onConfirmAction: () => void;
  onCancelConfirm: () => void;
  onDismissMutationError: () => void;
}

function DoctorCard({
  doctor,
  isExpanded,
  isLoadingDetail,
  detail,
  detailError,
  confirmAction,
  pendingMutation,
  actionsDisabled,
  mutationError,
  showSuspensionActions,
  onToggleDetails,
  onRetryDetails,
  onRequestAction,
  onConfirmAction,
  onCancelConfirm,
  onDismissMutationError,
}: DoctorCardProps) {
  const detailsId = `doctor-details-${doctor._id}`;
  const confirmId = `doctor-confirm-${doctor._id}`;
  const isPending = pendingMutation !== null;
  const isConfirmPending = Boolean(
    confirmAction &&
      pendingMutation &&
      pendingMutation.kind === confirmAction.kind &&
      pendingMutation.target === confirmAction.target,
  );
  const confirmCopy = confirmAction
    ? getConfirmCopy(
        confirmAction.kind,
        confirmAction.target,
        doctor.isVerified,
      )
    : null;
  const experienceLabel = `${doctor.experienceYears} ${
    doctor.experienceYears === 1 ? "year" : "years"
  }`;

  return (
    <article
      aria-busy={isPending}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-semibold text-teal-700">
            {doctor.name?.trim() ? (
              getInitials(doctor.name)
            ) : (
              <Stethoscope className="size-5" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                {doctor.name?.trim() || "Unnamed doctor"}
              </h3>
              <VerificationBadge isVerified={doctor.isVerified} />
              <SuspensionBadge isSuspended={doctor.isSuspended} />
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>
                Doctor ID:{" "}
                <span className="font-mono text-slate-600">
                  {doctor.doctorId || "Unavailable"}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 break-all">
                <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                {doctor.email || "Email unavailable"}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleDetails}
            aria-expanded={isExpanded}
            aria-controls={isExpanded ? detailsId : undefined}
            disabled={actionsDisabled}
          >
            {isExpanded ? (
              <ChevronUp className="size-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3.5" aria-hidden="true" />
            )}
            {isExpanded ? "Hide details" : "View details"}
          </Button>
        </div>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <InfoTile
          icon={Stethoscope}
          label="Specialization"
          value={doctor.specialization?.trim() || "Not provided"}
        />
        <InfoTile
          icon={Building2}
          label="Hospital"
          value={doctor.hospital?.trim() || "Not provided"}
        />
        <InfoTile
          icon={CreditCard}
          label="Consultation fee"
          value={formatFee(doctor.consultationFee)}
        />
        <InfoTile
          icon={GraduationCap}
          label="Experience"
          value={experienceLabel}
        />
      </dl>

      <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Verification
          </span>
          {doctor.isVerified ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
              onClick={() => onRequestAction("verification", false)}
              disabled={actionsDisabled}
              aria-controls={confirmId}
            >
              <Ban className="size-3.5" aria-hidden="true" />
              Revoke verification
            </Button>
          ) : (
            <>
              <Button
                type="button"
                size="sm"
                onClick={() => onRequestAction("verification", true)}
                disabled={actionsDisabled}
                aria-controls={confirmId}
              >
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Approve
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
                onClick={() => onRequestAction("verification", false)}
                disabled={actionsDisabled}
                aria-controls={confirmId}
              >
                <Ban className="size-3.5" aria-hidden="true" />
                Reject
              </Button>
            </>
          )}
        </div>

        {showSuspensionActions && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Account access
            </span>
            {doctor.isSuspended ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRequestAction("suspension", false)}
                disabled={actionsDisabled}
                aria-controls={confirmId}
              >
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Reactivate
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
                onClick={() => onRequestAction("suspension", true)}
                disabled={actionsDisabled}
                aria-controls={confirmId}
              >
                <UserX className="size-3.5" aria-hidden="true" />
                Suspend
              </Button>
            )}
          </div>
        )}
      </div>

      {confirmAction && confirmCopy && (
        <ConfirmPanel
          id={confirmId}
          title={confirmCopy.title}
          description={confirmCopy.description}
          confirmLabel={confirmCopy.confirmLabel}
          pendingLabel={confirmCopy.pendingLabel}
          tone={confirmCopy.tone}
          isPending={isConfirmPending}
          onConfirm={onConfirmAction}
          onCancel={onCancelConfirm}
        />
      )}

      {isExpanded && (
        <div
          id={detailsId}
          className="mt-4 border-t border-slate-100 pt-4"
        >
          {isLoadingDetail ? (
            <DetailLoading label="Loading doctor details..." />
          ) : detailError ? (
            <ErrorPanel
              compact
              title={getDoctorDetailErrorTitle(detailError)}
              error={detailError}
              onRetry={onRetryDetails}
            />
          ) : detail ? (
            <div className="space-y-4">
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <InfoTile
                  icon={GraduationCap}
                  label="Qualification"
                  value={detail.qualification?.trim() || "Not provided"}
                />
                <InfoTile
                  icon={Star}
                  label="Rating"
                  value={`${
                    Number.isFinite(detail.rating)
                      ? detail.rating.toFixed(1)
                      : "0.0"
                  } (${detail.reviewCount} ${
                    detail.reviewCount === 1 ? "review" : "reviews"
                  })`}
                />
                <InfoTile
                  icon={UserCog}
                  label="Listing claim"
                  value={detail.isClaimed ? "Claimed" : "Not claimed"}
                />
                <InfoTile
                  icon={BadgeCheck}
                  label="Featured listing"
                  value={detail.isFeatured ? "Featured" : "Not featured"}
                />
              </dl>

              {detail.bio?.trim() && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Bio
                  </p>
                  <p className="mt-1.5 text-sm leading-6 text-slate-700">
                    {detail.bio}
                  </p>
                </div>
              )}

              <DetailSection title="Linked Better Auth account">
                {detail.account ? (
                  <>
                    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <InfoTile
                        icon={UserRound}
                        label="Account name"
                        value={detail.account.name.trim() || "Not provided"}
                      />
                      <InfoTile
                        icon={Mail}
                        label="Account email"
                        value={detail.account.email.trim() || "Not provided"}
                      />
                      <InfoTile
                        icon={ShieldCheck}
                        label="Role"
                        value={detail.account.role || "Unknown"}
                      />
                      <InfoTile
                        icon={BadgeCheck}
                        label="Account status"
                        value={`${
                          detail.account.emailVerified
                            ? "Email verified"
                            : "Email unverified"
                        } · ${
                          detail.account.isSuspended ? "Suspended" : "Active"
                        }`}
                      />
                    </dl>
                    <p className="mt-3 break-all text-xs text-slate-500">
                      Account ID:{" "}
                      <span className="font-mono text-slate-600">
                        {detail.account._id}
                      </span>
                    </p>
                  </>
                ) : (
                  <p className="text-sm leading-6 text-slate-600">
                    No linked Better Auth account was found for this doctor
                    record.
                  </p>
                )}
                <p className="mt-2 break-all text-xs text-slate-500">
                  Doctor user ID:{" "}
                  <span className="font-mono text-slate-600">
                    {detail.userId || "Unavailable"}
                  </span>
                </p>
              </DetailSection>

              <p className="text-xs text-slate-500">
                Created{" "}
                {detail.createdAt
                  ? formatDateTime(detail.createdAt)
                  : "date unavailable"}{" "}
                · Last updated{" "}
                {detail.updatedAt
                  ? formatDateTime(detail.updatedAt)
                  : "date unavailable"}
              </p>
            </div>
          ) : null}
        </div>
      )}

      {mutationError && (
        <div className="mt-4">
          <ErrorPanel
            compact
            title={getMutationErrorTitle(
              mutationError,
              "Unable to update doctor",
              "Doctor not found",
            )}
            error={mutationError}
            onDismiss={onDismissMutationError}
          />
        </div>
      )}
    </article>
  );
}

export function AdminDoctorDirectory({
  variant,
}: {
  variant: DirectoryVariant;
}) {
  const isVerificationPage = variant === "verification";

  const [filters, setFilters] = useState<DoctorFilters>(() =>
    createInitialFilters(variant),
  );
  const [searchInput, setSearchInput] = useState("");

  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [listError, setListError] = useState<ErrorState | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminDoctorDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<ErrorState | null>(null);

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null,
  );
  const [pendingMutation, setPendingMutation] =
    useState<PendingMutation | null>(null);
  const [mutationError, setMutationError] =
    useState<MutationErrorState | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const listRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);

  const loadDoctors = useCallback(
    async (nextFilters: DoctorFilters, showLoading = true) => {
      const requestId = ++listRequestIdRef.current;

      try {
        const data = await fetchAdminDoctors(toDoctorQuery(nextFilters));

        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setDoctors(data);
        setListError(null);
        setHasLoaded(true);
      } catch (error) {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setDoctors([]);
        setListError(
          toErrorState(
            error,
            "Your session has expired. Please sign in again to manage doctors.",
          ),
        );
        setHasLoaded(true);
      } finally {
        if (requestId === listRequestIdRef.current && showLoading) {
          setIsLoadingList(false);
        }
      }
    },
    [],
  );

  const loadDoctorDetail = useCallback((doctorId: string) => {
    const requestId = ++detailRequestIdRef.current;
    setIsLoadingDetail(true);
    setDetailError(null);

    fetchAdminDoctorById(doctorId)
      .then((data) => {
        if (requestId !== detailRequestIdRef.current) {
          return;
        }

        setDetail(data);
      })
      .catch((error: unknown) => {
        if (requestId !== detailRequestIdRef.current) {
          return;
        }

        setDetailError(
          toErrorState(
            error,
            "Your session has expired. Please sign in again to manage doctors.",
          ),
        );
      })
      .finally(() => {
        if (requestId === detailRequestIdRef.current) {
          setIsLoadingDetail(false);
        }
      });
  }, []);

  useEffect(() => {
    const requestId = ++listRequestIdRef.current;

    fetchAdminDoctors(toDoctorQuery(createInitialFilters(variant)))
      .then((data) => {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setDoctors(data);
        setListError(null);
        setHasLoaded(true);
      })
      .catch((error: unknown) => {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setDoctors([]);
        setListError(
          toErrorState(
            error,
            "Your session has expired. Please sign in again to manage doctors.",
          ),
        );
        setHasLoaded(true);
      })
      .finally(() => {
        if (requestId === listRequestIdRef.current) {
          setIsLoadingList(false);
        }
      });

    return () => {
      listRequestIdRef.current += 1;
      detailRequestIdRef.current += 1;
    };
  }, [variant]);

  useEffect(() => {
    if (!successMessage) {
      return;
    }

    const timer = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  function resetDetail() {
    detailRequestIdRef.current += 1;
    setExpandedId(null);
    setDetail(null);
    setDetailError(null);
    setIsLoadingDetail(false);
  }

  function clearFeedback() {
    setSuccessMessage(null);
    setMutationError(null);
  }

  function applyFilters(next: DoctorFilters) {
    if (pendingMutation) {
      return;
    }

    if (
      next.search === filters.search &&
      next.verification === filters.verification &&
      next.suspension === filters.suspension
    ) {
      return;
    }

    setFilters(next);
    setConfirmAction(null);
    clearFeedback();
    resetDetail();
    setDoctors([]);
    setIsLoadingList(true);
    setListError(null);
    void loadDoctors(next, true);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters({ ...filters, search: searchInput.trim() });
  }

  function handleClearFilters() {
    if (pendingMutation) {
      return;
    }

    setSearchInput("");
    applyFilters({ search: "", verification: "", suspension: "" });
  }

  function handleRefresh() {
    if (isLoadingList || pendingMutation) {
      return;
    }

    setConfirmAction(null);
    clearFeedback();
    resetDetail();
    setIsLoadingList(true);
    void loadDoctors(filters, true);
  }

  function handleToggleDetails(doctorId: string) {
    if (pendingMutation) {
      return;
    }

    if (expandedId === doctorId) {
      resetDetail();
      return;
    }

    setExpandedId(doctorId);
    setDetail(null);
    loadDoctorDetail(doctorId);
  }

  function handleRequestAction(
    doctorId: string,
    kind: MutationKind,
    target: boolean,
  ) {
    if (isLoadingList || pendingMutation) {
      return;
    }

    setConfirmAction({ doctorId, kind, target });
    clearFeedback();
  }

  function handleCancelConfirm() {
    if (pendingMutation) {
      return;
    }

    setConfirmAction(null);
  }

  async function handleConfirmAction() {
    if (!confirmAction || pendingMutation) {
      return;
    }

    const { doctorId, kind, target } = confirmAction;
    const wasVerified =
      doctors.find((doctor) => doctor._id === doctorId)?.isVerified ?? false;

    setPendingMutation({ doctorId, kind, target });
    clearFeedback();

    try {
      const updated =
        kind === "verification"
          ? await updateAdminDoctorVerification(doctorId, target)
          : await updateAdminDoctorSuspension(doctorId, target);

      setDoctors((current) =>
        current.map((doctor) =>
          doctor._id === updated._id ? { ...doctor, ...updated } : doctor,
        ),
      );
      setDetail((current) =>
        current && current._id === updated._id
          ? { ...current, ...updated }
          : current,
      );

      if (expandedId === doctorId) {
        loadDoctorDetail(doctorId);
      }

      setConfirmAction(null);
      setSuccessMessage(getSuccessMessage(kind, target, wasVerified));

      await loadDoctors(filters, false);
    } catch (error) {
      const errorState = toErrorState(
        error,
        "Your session has expired. Please sign in again to manage doctors.",
      );
      setMutationError({ doctorId, error: errorState });

      if (
        error instanceof ApiRequestError &&
        (error.status === 404 || error.status === 400)
      ) {
        setConfirmAction(null);
        await loadDoctors(filters, false);
      }
    } finally {
      setPendingMutation(null);
    }
  }

  const hasActiveFilters = Boolean(
    filters.search || filters.verification || filters.suspension,
  );
  const actionsDisabled = isLoadingList || pendingMutation !== null;
  const verifiedCount = doctors.filter((doctor) => doctor.isVerified).length;
  const pendingVerificationCount = doctors.length - verifiedCount;
  const suspendedCount = doctors.filter(
    (doctor) => doctor.isSuspended,
  ).length;
  const orphanMutationError =
    mutationError &&
    !doctors.some((doctor) => doctor._id === mutationError.doctorId)
      ? mutationError.error
      : null;

  return (
    <DashboardPage>
      <PageHeading
        eyebrow={isVerificationPage ? "Trust and safety" : "Management"}
        title={
          isVerificationPage ? "Doctor Verification" : "Doctor Management"
        }
        description={
          isVerificationPage
            ? "Review doctor applications awaiting verification, inspect profile and linked account details, and approve or reject verification."
            : "Review practitioner accounts, manage verification decisions, and suspend or reactivate doctor access."
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleRefresh}
            disabled={isLoadingList || pendingMutation !== null}
          >
            <RefreshCw
              className={cn("size-4", isLoadingList && "animate-spin")}
              aria-hidden="true"
            />
            {isLoadingList
              ? hasLoaded
                ? "Refreshing..."
                : "Loading..."
              : "Refresh"}
          </Button>
        }
      />

      {successMessage && (
        <SuccessBanner
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
        />
      )}

      <Card className="mb-6 gap-0 shadow-xs">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="size-4 text-teal-600" aria-hidden="true" />
            {isVerificationPage ? "Verification filters" : "Doctor filters"}
          </CardTitle>
          <CardDescription>
            Search by name, email, doctor ID, specialization, or hospital and
            filter by verification and account status.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between"
          >
            <div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2 xl:col-span-1">
                <Label
                  htmlFor={`doctor-search-${variant}`}
                  className="text-xs font-medium text-slate-600"
                >
                  Search doctors
                </Label>
                <Input
                  id={`doctor-search-${variant}`}
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Name, email, ID, specialty..."
                  maxLength={100}
                  disabled={pendingMutation !== null}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor={`doctor-verification-${variant}`}
                  className="text-xs font-medium text-slate-600"
                >
                  Verification status
                </Label>
                <select
                  id={`doctor-verification-${variant}`}
                  value={filters.verification}
                  onChange={(event) =>
                    applyFilters({
                      ...filters,
                      verification: event.target.value as VerificationFilter,
                    })
                  }
                  disabled={pendingMutation !== null}
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 md:text-sm dark:bg-input/30"
                >
                  <option value="">All verification statuses</option>
                  <option value="unverified">Pending verification</option>
                  <option value="verified">Verified</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor={`doctor-suspension-${variant}`}
                  className="text-xs font-medium text-slate-600"
                >
                  Account status
                </Label>
                <select
                  id={`doctor-suspension-${variant}`}
                  value={filters.suspension}
                  onChange={(event) =>
                    applyFilters({
                      ...filters,
                      suspension: event.target.value as SuspensionFilter,
                    })
                  }
                  disabled={pendingMutation !== null}
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 md:text-sm dark:bg-input/30"
                >
                  <option value="">All account statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                size="lg"
                disabled={pendingMutation !== null}
              >
                <Search className="size-4" aria-hidden="true" />
                Search
              </Button>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={handleClearFilters}
                  disabled={pendingMutation !== null}
                >
                  <X className="size-4" aria-hidden="true" />
                  Clear filters
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {hasLoaded && listError ? (
        <ErrorPanel
          title={getListErrorTitle(listError, "Unable to load doctors")}
          error={listError}
          onRetry={handleRefresh}
        />
      ) : !hasLoaded || (isLoadingList && doctors.length === 0) ? (
        <AdminListSkeleton label="Loading doctors..." />
      ) : (
        <>
          {orphanMutationError && (
            <div className="mb-6">
              <ErrorPanel
                title={getMutationErrorTitle(
                  orphanMutationError,
                  "Unable to update doctor",
                  "Doctor not found",
                )}
                error={orphanMutationError}
                onDismiss={() => setMutationError(null)}
              />
            </div>
          )}

          <section
            aria-label="Doctor summary"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Doctors shown"
              value={doctors.length}
              detail="Matching the current filters"
              icon={Stethoscope}
            />
            <MetricCard
              label="Verified"
              value={verifiedCount}
              detail="Marked as verified in this result set"
              icon={BadgeCheck}
            />
            <MetricCard
              label="Pending verification"
              value={pendingVerificationCount}
              detail="Awaiting verification in this result set"
              icon={Clock}
            />
            <MetricCard
              label="Suspended"
              value={suspendedCount}
              detail="Blocked from doctor endpoints"
              icon={UserX}
            />
          </section>

          <div className="mt-6">
            {doctors.length === 0 ? (
              <EmptyState
                icon={Stethoscope}
                title={
                  hasActiveFilters
                    ? "No doctors match these filters"
                    : isVerificationPage
                      ? "No doctor applications to review"
                      : "No doctors found"
                }
                description={
                  hasActiveFilters
                    ? "Try a different search term, verification status, or account status, or clear the filters to view all doctors."
                    : isVerificationPage
                      ? "Doctor records will appear here once they are registered in the directory."
                      : "Registered doctor records will appear here once available."
                }
                actionLabel={hasActiveFilters ? "Clear filters" : undefined}
                onAction={
                  hasActiveFilters ? handleClearFilters : undefined
                }
              />
            ) : (
              <Card className="gap-0 shadow-xs">
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-base">
                    {isVerificationPage ? (
                      <BadgeCheck
                        className="size-4 text-teal-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <Stethoscope
                        className="size-4 text-teal-600"
                        aria-hidden="true"
                      />
                    )}
                    {isVerificationPage
                      ? "Verification queue"
                      : "Doctor directory"}
                  </CardTitle>
                  <CardDescription>
                    {getListDescription(doctors.length, filters, variant)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {doctors.map((doctor) => (
                    <DoctorCard
                      key={doctor._id}
                      doctor={doctor}
                      isExpanded={expandedId === doctor._id}
                      isLoadingDetail={
                        expandedId === doctor._id && isLoadingDetail
                      }
                      detail={expandedId === doctor._id ? detail : null}
                      detailError={
                        expandedId === doctor._id ? detailError : null
                      }
                      confirmAction={
                        confirmAction?.doctorId === doctor._id
                          ? confirmAction
                          : null
                      }
                      pendingMutation={
                        pendingMutation?.doctorId === doctor._id
                          ? pendingMutation
                          : null
                      }
                      actionsDisabled={actionsDisabled}
                      mutationError={
                        mutationError?.doctorId === doctor._id
                          ? mutationError.error
                          : null
                      }
                      showSuspensionActions={!isVerificationPage}
                      onToggleDetails={() =>
                        handleToggleDetails(doctor._id)
                      }
                      onRetryDetails={() => loadDoctorDetail(doctor._id)}
                      onRequestAction={(kind, target) =>
                        handleRequestAction(doctor._id, kind, target)
                      }
                      onConfirmAction={() => void handleConfirmAction()}
                      onCancelConfirm={handleCancelConfirm}
                      onDismissMutationError={() => setMutationError(null)}
                    />
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xs">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-teal-600"
          aria-hidden="true"
        />
        <p className="leading-6">
          {isVerificationPage
            ? "Verification decisions update the existing isVerified field through the administrator session. The backend does not store credential documents or a separate rejection reason, so none are displayed or simulated."
            : "Verification and suspension changes are authorized by the backend administrator session. Only the selected status flag is sent; roles and user identifiers are never supplied by the browser."}
        </p>
      </div>
    </DashboardPage>
  );
}
