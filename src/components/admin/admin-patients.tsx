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
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  Filter,
  LockKeyhole,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  UsersRound,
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
  fetchAdminPatientById,
  fetchAdminPatients,
  getListErrorTitle,
  getMutationErrorTitle,
  toErrorState,
  updateAdminPatientSuspension,
  type AdminPatient,
  type ErrorState,
  type PatientQueryFilters,
} from "@/lib/admin-api";
import {
  AdminListSkeleton,
  ConfirmPanel,
  DetailLoading,
  DetailSection,
  EmailVerificationBadge,
  EmptyState,
  ErrorPanel,
  InfoTile,
  SuccessBanner,
  SuspensionBadge,
  formatDateTime,
  getInitials,
} from "@/components/admin/admin-ui";

type SuspensionFilter = "" | "suspended" | "active";

interface PatientFilters {
  search: string;
  suspension: SuspensionFilter;
}

interface ConfirmAction {
  patientId: string;
  isSuspended: boolean;
}

interface PendingMutation {
  patientId: string;
  isSuspended: boolean;
}

interface MutationErrorState {
  patientId: string;
  error: ErrorState;
}

const INITIAL_FILTERS: PatientFilters = {
  search: "",
  suspension: "",
};

function toPatientQuery(filters: PatientFilters): PatientQueryFilters {
  const query: PatientQueryFilters = {};
  const search = filters.search.trim();

  if (search) {
    query.search = search;
  }

  if (filters.suspension === "suspended") {
    query.isSuspended = true;
  } else if (filters.suspension === "active") {
    query.isSuspended = false;
  }

  return query;
}

function getConfirmCopy(isSuspended: boolean): {
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  tone: "default" | "danger";
} {
  if (isSuspended) {
    return {
      title: "Suspend this patient account?",
      description:
        "The patient will be blocked from patient endpoints until the account is reactivated.",
      confirmLabel: "Suspend account",
      pendingLabel: "Suspending...",
      tone: "danger",
    };
  }

  return {
    title: "Reactivate this patient account?",
    description: "The patient will regain access to patient endpoints.",
    confirmLabel: "Reactivate account",
    pendingLabel: "Reactivating...",
    tone: "default",
  };
}

function getPatientDetailErrorTitle(error: ErrorState): string {
  if (error.status === 404) {
    return "Patient not found";
  }

  return getListErrorTitle(error, "Unable to load patient details");
}

function getListDescription(count: number, filters: PatientFilters): string {
  const label = `${count} ${count === 1 ? "patient" : "patients"}`;
  const qualifiers: string[] = [];

  if (filters.suspension === "suspended") {
    qualifiers.push("suspended");
  } else if (filters.suspension === "active") {
    qualifiers.push("active");
  }

  if (filters.search.trim()) {
    qualifiers.push(`matching "${filters.search.trim()}"`);
  }

  if (qualifiers.length === 0) {
    return `${label} loaded from the patient directory.`;
  }

  return `${label} matching the current filters (${qualifiers.join(", ")}).`;
}

interface PatientCardProps {
  patient: AdminPatient;
  isExpanded: boolean;
  isLoadingDetail: boolean;
  detail: AdminPatient | null;
  detailError: ErrorState | null;
  confirmAction: ConfirmAction | null;
  pendingMutation: PendingMutation | null;
  actionsDisabled: boolean;
  mutationError: ErrorState | null;
  onToggleDetails: () => void;
  onRetryDetails: () => void;
  onRequestSuspendChange: (isSuspended: boolean) => void;
  onConfirmAction: () => void;
  onCancelConfirm: () => void;
  onDismissMutationError: () => void;
}

function PatientCard({
  patient,
  isExpanded,
  isLoadingDetail,
  detail,
  detailError,
  confirmAction,
  pendingMutation,
  actionsDisabled,
  mutationError,
  onToggleDetails,
  onRetryDetails,
  onRequestSuspendChange,
  onConfirmAction,
  onCancelConfirm,
  onDismissMutationError,
}: PatientCardProps) {
  const detailsId = `patient-details-${patient._id}`;
  const confirmId = `patient-confirm-${patient._id}`;
  const isPending = pendingMutation !== null;
  const isConfirmPending = Boolean(
    confirmAction &&
      pendingMutation &&
      pendingMutation.isSuspended === confirmAction.isSuspended,
  );
  const confirmCopy = confirmAction
    ? getConfirmCopy(confirmAction.isSuspended)
    : null;

  return (
    <article
      aria-busy={isPending}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-semibold text-teal-700">
            {patient.name?.trim() ? (
              getInitials(patient.name, "PT")
            ) : (
              <UsersRound className="size-5" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                {patient.name?.trim() || "Unnamed patient"}
              </h3>
              <SuspensionBadge isSuspended={patient.isSuspended} />
              <EmailVerificationBadge isVerified={patient.emailVerified} />
            </div>
            <p className="mt-1 break-all text-xs text-slate-500">
              Patient ID:{" "}
              <span className="font-mono text-slate-600">{patient._id}</span>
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
          icon={Mail}
          label="Email"
          value={patient.email?.trim() || "Not provided"}
        />
        <InfoTile
          icon={UserRound}
          label="Role"
          value={patient.role}
        />
        <InfoTile
          icon={CalendarDays}
          label="Registered"
          value={
            patient.createdAt
              ? formatDateTime(patient.createdAt)
              : "Unavailable"
          }
        />
        <InfoTile
          icon={Clock}
          label="Last updated"
          value={
            patient.updatedAt
              ? formatDateTime(patient.updatedAt)
              : "Unavailable"
          }
        />
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Account access
        </span>
        {patient.isSuspended ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRequestSuspendChange(false)}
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
            onClick={() => onRequestSuspendChange(true)}
            disabled={actionsDisabled}
            aria-controls={confirmId}
          >
            <UserX className="size-3.5" aria-hidden="true" />
            Suspend
          </Button>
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
            <DetailLoading label="Loading patient details..." />
          ) : detailError ? (
            <ErrorPanel
              compact
              title={getPatientDetailErrorTitle(detailError)}
              error={detailError}
              onRetry={onRetryDetails}
            />
          ) : detail ? (
            <div className="space-y-4">
              <DetailSection title="Patient account details">
                <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <InfoTile
                    icon={UserRound}
                    label="Role"
                    value={detail.role}
                  />
                  <InfoTile
                    icon={BadgeCheck}
                    label="Email verification"
                    value={
                      detail.emailVerified ? "Verified" : "Unverified"
                    }
                  />
                  <InfoTile
                    icon={ShieldCheck}
                    label="Account status"
                    value={detail.isSuspended ? "Suspended" : "Active"}
                  />
                  <InfoTile
                    icon={CalendarDays}
                    label="Registered"
                    value={
                      detail.createdAt
                        ? formatDateTime(detail.createdAt)
                        : "Unavailable"
                    }
                  />
                </dl>
                <p className="mt-3 break-all text-xs text-slate-500">
                  Account ID:{" "}
                  <span className="font-mono text-slate-600">
                    {detail._id}
                  </span>
                </p>
              </DetailSection>

              <p className="text-xs text-slate-500">
                Last updated{" "}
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
              "Unable to update patient",
              "Patient not found",
            )}
            error={mutationError}
            onDismiss={onDismissMutationError}
          />
        </div>
      )}
    </article>
  );
}

export function AdminPatients() {
  const [filters, setFilters] = useState<PatientFilters>(INITIAL_FILTERS);
  const [searchInput, setSearchInput] = useState("");

  const [patients, setPatients] = useState<AdminPatient[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [listError, setListError] = useState<ErrorState | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminPatient | null>(null);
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

  const loadPatients = useCallback(
    async (nextFilters: PatientFilters, showLoading = true) => {
      const requestId = ++listRequestIdRef.current;

      try {
        const data = await fetchAdminPatients(toPatientQuery(nextFilters));

        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setPatients(data);
        setListError(null);
        setHasLoaded(true);
      } catch (error) {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setPatients([]);
        setListError(
          toErrorState(
            error,
            "Your session has expired. Please sign in again to manage patients.",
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

  const loadPatientDetail = useCallback((patientId: string) => {
    const requestId = ++detailRequestIdRef.current;
    setIsLoadingDetail(true);
    setDetailError(null);

    fetchAdminPatientById(patientId)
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
            "Your session has expired. Please sign in again to manage patients.",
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

    fetchAdminPatients(toPatientQuery(INITIAL_FILTERS))
      .then((data) => {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setPatients(data);
        setListError(null);
        setHasLoaded(true);
      })
      .catch((error: unknown) => {
        if (requestId !== listRequestIdRef.current) {
          return;
        }

        setPatients([]);
        setListError(
          toErrorState(
            error,
            "Your session has expired. Please sign in again to manage patients.",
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
  }, []);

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

  function applyFilters(next: PatientFilters) {
    if (pendingMutation) {
      return;
    }

    if (
      next.search === filters.search &&
      next.suspension === filters.suspension
    ) {
      return;
    }

    setFilters(next);
    setConfirmAction(null);
    clearFeedback();
    resetDetail();
    setPatients([]);
    setIsLoadingList(true);
    setListError(null);
    void loadPatients(next, true);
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
    applyFilters({ search: "", suspension: "" });
  }

  function handleRefresh() {
    if (isLoadingList || pendingMutation) {
      return;
    }

    setConfirmAction(null);
    clearFeedback();
    resetDetail();
    setIsLoadingList(true);
    void loadPatients(filters, true);
  }

  function handleToggleDetails(patientId: string) {
    if (pendingMutation) {
      return;
    }

    if (expandedId === patientId) {
      resetDetail();
      return;
    }

    setExpandedId(patientId);
    setDetail(null);
    loadPatientDetail(patientId);
  }

  function handleRequestSuspendChange(patientId: string, isSuspended: boolean) {
    if (isLoadingList || pendingMutation) {
      return;
    }

    setConfirmAction({ patientId, isSuspended });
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

    const { patientId, isSuspended } = confirmAction;

    setPendingMutation({ patientId, isSuspended });
    clearFeedback();

    try {
      const updated = await updateAdminPatientSuspension(
        patientId,
        isSuspended,
      );

      setPatients((current) =>
        current.map((patient) =>
          patient._id === updated._id ? { ...patient, ...updated } : patient,
        ),
      );
      setDetail((current) =>
        current && current._id === updated._id
          ? { ...current, ...updated }
          : current,
      );

      if (expandedId === patientId) {
        loadPatientDetail(patientId);
      }

      setConfirmAction(null);
      setSuccessMessage(
        updated.isSuspended
          ? "Patient account suspended."
          : "Patient account reactivated.",
      );

      await loadPatients(filters, false);
    } catch (error) {
      const errorState = toErrorState(
        error,
        "Your session has expired. Please sign in again to manage patients.",
      );
      setMutationError({ patientId, error: errorState });

      if (
        error instanceof ApiRequestError &&
        (error.status === 404 || error.status === 400)
      ) {
        setConfirmAction(null);
        await loadPatients(filters, false);
      }
    } finally {
      setPendingMutation(null);
    }
  }

  const hasActiveFilters = Boolean(filters.search || filters.suspension);
  const actionsDisabled = isLoadingList || pendingMutation !== null;
  const activeCount = patients.filter((patient) => !patient.isSuspended).length;
  const suspendedCount = patients.filter(
    (patient) => patient.isSuspended,
  ).length;
  const emailVerifiedCount = patients.filter(
    (patient) => patient.emailVerified,
  ).length;
  const orphanMutationError =
    mutationError &&
    !patients.some((patient) => patient._id === mutationError.patientId)
      ? mutationError.error
      : null;

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Management"
        title="Patient Management"
        description="Review registered patient accounts, inspect account details, and suspend or reactivate patient access."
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
            Patient filters
          </CardTitle>
          <CardDescription>
            Search by patient name or email and filter by account status.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
          >
            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="admin-patient-search"
                  className="text-xs font-medium text-slate-600"
                >
                  Search patients
                </Label>
                <Input
                  id="admin-patient-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Name or email..."
                  maxLength={100}
                  disabled={pendingMutation !== null}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="admin-patient-suspension"
                  className="text-xs font-medium text-slate-600"
                >
                  Account status
                </Label>
                <select
                  id="admin-patient-suspension"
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
          title={getListErrorTitle(listError, "Unable to load patients")}
          error={listError}
          onRetry={handleRefresh}
        />
      ) : !hasLoaded || (isLoadingList && patients.length === 0) ? (
        <AdminListSkeleton label="Loading patients..." />
      ) : (
        <>
          {orphanMutationError && (
            <div className="mb-6">
              <ErrorPanel
                title={getMutationErrorTitle(
                  orphanMutationError,
                  "Unable to update patient",
                  "Patient not found",
                )}
                error={orphanMutationError}
                onDismiss={() => setMutationError(null)}
              />
            </div>
          )}

          <section
            aria-label="Patient summary"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label="Patients shown"
              value={patients.length}
              detail="Matching the current filters"
              icon={UsersRound}
            />
            <MetricCard
              label="Active"
              value={activeCount}
              detail="Accounts able to access patient endpoints"
              icon={ShieldCheck}
            />
            <MetricCard
              label="Suspended"
              value={suspendedCount}
              detail="Accounts blocked from patient endpoints"
              icon={UserX}
            />
            <MetricCard
              label="Email verified"
              value={emailVerifiedCount}
              detail="Verified patient email addresses"
              icon={BadgeCheck}
            />
          </section>

          <div className="mt-6">
            {patients.length === 0 ? (
              <EmptyState
                icon={UsersRound}
                title={
                  hasActiveFilters
                    ? "No patients match these filters"
                    : "No patients found"
                }
                description={
                  hasActiveFilters
                    ? "Try a different search term or account status, or clear the filters to view all registered patients."
                    : "Registered patient accounts will appear here once available."
                }
                actionLabel={hasActiveFilters ? "Clear filters" : undefined}
                onAction={hasActiveFilters ? handleClearFilters : undefined}
              />
            ) : (
              <Card className="gap-0 shadow-xs">
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <UsersRound
                      className="size-4 text-teal-600"
                      aria-hidden="true"
                    />
                    Patient directory
                  </CardTitle>
                  <CardDescription>
                    {getListDescription(patients.length, filters)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {patients.map((patient) => (
                    <PatientCard
                      key={patient._id}
                      patient={patient}
                      isExpanded={expandedId === patient._id}
                      isLoadingDetail={
                        expandedId === patient._id && isLoadingDetail
                      }
                      detail={expandedId === patient._id ? detail : null}
                      detailError={
                        expandedId === patient._id ? detailError : null
                      }
                      confirmAction={
                        confirmAction?.patientId === patient._id
                          ? confirmAction
                          : null
                      }
                      pendingMutation={
                        pendingMutation?.patientId === patient._id
                          ? pendingMutation
                          : null
                      }
                      actionsDisabled={actionsDisabled}
                      mutationError={
                        mutationError?.patientId === patient._id
                          ? mutationError.error
                          : null
                      }
                      onToggleDetails={() =>
                        handleToggleDetails(patient._id)
                      }
                      onRetryDetails={() =>
                        loadPatientDetail(patient._id)
                      }
                      onRequestSuspendChange={(isSuspended) =>
                        handleRequestSuspendChange(patient._id, isSuspended)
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
        <LockKeyhole
          className="mt-0.5 size-4 shrink-0 text-teal-600"
          aria-hidden="true"
        />
        <p className="leading-6">
          Patient suspension is stored on the Better Auth user account and is
          enforced by the backend on patient endpoints. Role and user
          identifiers are never supplied by the browser.
        </p>
      </div>
    </DashboardPage>
  );
}
