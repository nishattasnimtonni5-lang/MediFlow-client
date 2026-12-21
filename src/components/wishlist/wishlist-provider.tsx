"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { authClient } from "@/lib/auth-client";
import {
  fetchSavedSpecialists,
  removeSavedSpecialist,
  saveSpecialist,
  type SavedSpecialistEntry,
} from "@/lib/wishlist";

interface WishlistContextValue {
  isPatient: boolean;
  sessionPending: boolean;
  entries: SavedSpecialistEntry[];
  savedDoctorIds: Set<string>;
  hasLoaded: boolean;
  loading: boolean;
  error: string | null;
  pendingDoctorIds: Set<string>;
  refresh: () => Promise<void>;
  toggleSaved: (doctorId: string) => Promise<boolean>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim()
    ? error.message
    : fallback;
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userRole = (session?.user as { role?: string | null } | undefined)
    ?.role;
  const patientId = session?.user?.id ?? null;
  const isPatient = userRole === "patient" && Boolean(patientId);

  const [entries, setEntries] = useState<SavedSpecialistEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingDoctorIds, setPendingDoctorIds] = useState<Set<string>>(
    () => new Set(),
  );
  const entriesRef = useRef(entries);

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  const loadWishlist = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const data = await fetchSavedSpecialists(signal);
      if (signal?.aborted) {
        return;
      }
      setEntries(data);
      setError(null);
    } catch (loadError) {
      if (signal?.aborted) {
        return;
      }
      if (loadError instanceof DOMException && loadError.name === "AbortError") {
        return;
      }
      setError(
        getErrorMessage(loadError, "Unable to load saved specialists."),
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (sessionPending) {
      return;
    }

    if (!isPatient || !patientId) {
      setEntries([]);
      setLoading(false);
      setLoadedFor(null);
      setError(null);
      setPendingDoctorIds(new Set());
      return;
    }

    const controller = new AbortController();
    setLoadedFor(null);
    void loadWishlist(controller.signal).finally(() => {
      if (!controller.signal.aborted) {
        setLoadedFor(patientId);
      }
    });

    return () => controller.abort();
  }, [isPatient, patientId, sessionPending, loadWishlist]);

  const refresh = useCallback(async () => {
    if (!isPatient || !patientId) {
      return;
    }
    await loadWishlist();
  }, [isPatient, patientId, loadWishlist]);

  const toggleSaved = useCallback(
    async (rawDoctorId: string): Promise<boolean> => {
      const doctorId = rawDoctorId.trim();

      if (!isPatient || !patientId) {
        throw new Error("Sign in as a patient to save specialists.");
      }
      if (!doctorId) {
        throw new Error("Specialist ID is missing.");
      }

      setPendingDoctorIds((previous) => {
        const next = new Set(previous);
        next.add(doctorId);
        return next;
      });

      try {
        const alreadySaved = entriesRef.current.some(
          (entry) => entry.doctorId === doctorId,
        );

        if (alreadySaved) {
          await removeSavedSpecialist(doctorId);
          setEntries((previous) =>
            previous.filter((entry) => entry.doctorId !== doctorId),
          );
          setError(null);
          return false;
        }

        const saved = await saveSpecialist(doctorId);
        setEntries((previous) =>
          previous.some((entry) => entry.doctorId === saved.doctorId)
            ? previous
            : [saved, ...previous],
        );
        setError(null);
        return true;
      } catch (toggleError) {
        const message = getErrorMessage(
          toggleError,
          "Could not update saved specialists. Please try again.",
        );
        setError(message);
        throw new Error(message);
      } finally {
        setPendingDoctorIds((previous) => {
          const next = new Set(previous);
          next.delete(doctorId);
          return next;
        });
      }
    },
    [isPatient, patientId],
  );

  const savedDoctorIds = useMemo(
    () => new Set(entries.map((entry) => entry.doctorId)),
    [entries],
  );
  const hasLoaded = isPatient && loadedFor === patientId;

  const value = useMemo<WishlistContextValue>(
    () => ({
      isPatient,
      sessionPending,
      entries,
      savedDoctorIds,
      hasLoaded,
      loading,
      error,
      pendingDoctorIds,
      refresh,
      toggleSaved,
    }),
    [
      isPatient,
      sessionPending,
      entries,
      savedDoctorIds,
      hasLoaded,
      loading,
      error,
      pendingDoctorIds,
      refresh,
      toggleSaved,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }

  return context;
}
