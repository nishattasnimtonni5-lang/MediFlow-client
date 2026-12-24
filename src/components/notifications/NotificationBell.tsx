"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  CalendarCheck,
  CheckCheck,
  CreditCard,
  ListOrdered,
  Loader2,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  fetchNotifications,
  markNotificationsRead,
  type NotificationItem,
  type NotificationKind,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";

const POLL_INTERVAL_MS = 15_000;

const KIND_ICONS: Record<NotificationKind, typeof Bell> = {
  appointment: CalendarCheck,
  queue: ListOrdered,
  payment: CreditCard,
  verification: BadgeCheck,
  system: Bell,
};

const KIND_STYLES: Record<NotificationKind, string> = {
  appointment: "bg-teal-50 text-teal-700",
  queue: "bg-sky-50 text-sky-700",
  payment: "bg-emerald-50 text-emerald-700",
  verification: "bg-amber-50 text-amber-700",
  system: "bg-slate-100 text-slate-600",
};

function formatRelativeTime(value: string): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return "";
  }

  const diffMs = Date.now() - timestamp;
  if (diffMs < 0) {
    return "Just now";
  }

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) {
    return "Just now";
  }
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days}d ago`;
  }

  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function NotificationBell({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await fetchNotifications(signal);
      if (!mountedRef.current) {
        return;
      }
      setItems(data.items);
      setUnreadCount(data.unreadCount);
      setError(null);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (!mountedRef.current) {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load notifications right now.",
      );
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();
    const initialLoad = window.setTimeout(() => {
      void load(controller.signal);
    }, 0);

    const interval = window.setInterval(() => {
      void load();
    }, POLL_INTERVAL_MS);
    const handleFocus = () => {
      void load();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      mountedRef.current = false;
      controller.abort();
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [load]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      void load();
    }
  };

  const handleMarkAllRead = async () => {
    if (marking || unreadCount === 0) {
      return;
    }

    setMarking(true);
    try {
      await markNotificationsRead();
      setItems((current) =>
        current.map((item) => ({ ...item, read: true })),
      );
      setUnreadCount(0);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark notifications as read.",
      );
    } finally {
      setMarking(false);
    }
  };

  const handleItemClick = () => {
    if (unreadCount > 0) {
      void handleMarkAllRead();
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        type="button"
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        className={cn(
          "relative inline-flex size-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950",
          className,
        )}
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="pointer-events-none absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[min(22rem,calc(100vw-2rem))] overflow-hidden p-0"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">
              Notifications
            </p>
            <p className="text-xs text-slate-500">
              {unreadCount > 0
                ? `${unreadCount} unread`
                : "You're all caught up"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={marking}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {marking ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCheck className="size-3.5" aria-hidden="true" />
              )}
              Mark all read
            </button>
          )}
        </div>

        <div className="max-h-96 overflow-y-auto p-1">
          {loading && items.length === 0 ? (
            <div className="flex items-center justify-center gap-2 px-3 py-8 text-sm text-slate-500">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Loading notifications…
            </div>
          ) : items.length === 0 ? (
            <div className="px-3 py-10 text-center">
              <Bell
                className="mx-auto size-8 text-slate-300"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-medium text-slate-700">
                No notifications yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                New appointments and queue updates will appear here.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const Icon = KIND_ICONS[item.kind] ?? Bell;

              return (
                <DropdownMenuItem
                  key={item.id}
                  render={<Link href={item.href} />}
                  onClick={handleItemClick}
                  className="items-start gap-3 rounded-lg px-3 py-2.5"
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                      KIND_STYLES[item.kind],
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start gap-2">
                      <span
                        className={cn(
                          "block text-sm",
                          item.read
                            ? "font-medium text-slate-700"
                            : "font-semibold text-slate-900",
                        )}
                      >
                        {item.title}
                      </span>
                      {!item.read && (
                        <span
                          className="mt-1.5 size-2 shrink-0 rounded-full bg-teal-600"
                          aria-label="Unread"
                        />
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-[11px] font-medium text-slate-400">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </span>
                </DropdownMenuItem>
              );
            })
          )}
        </div>

        {error && (
          <p className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-600">
            {error}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
