"use client";

import { createContext, useContext, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  CalendarDays,
  ChevronRight,
  HeartPulse,
  LayoutDashboard,
  Stethoscope,
  UserRound,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface AdminIdentity {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

const AdminIdentityContext = createContext<AdminIdentity | null>(null);

const navigation = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/doctors", label: "Doctors", icon: Stethoscope },
  { href: "/admin/patients", label: "Patients", icon: UsersRound },
  { href: "/admin/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/admin/profile", label: "Admin profile", icon: UserRound },
];

function isActivePath(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname.startsWith(href);
}

function AdminNavigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin navigation"
      className={cn(
        mobile
          ? "flex gap-1 overflow-x-auto border-t border-slate-200 px-4 py-2 lg:hidden"
          : "space-y-1",
      )}
    >
      {navigation.map(({ href, label, icon: Icon }) => {
        const active = isActivePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-lg text-sm font-medium transition-colors",
              mobile
                ? "px-3 py-2"
                : "px-3 py-2.5",
              active
                ? "bg-teal-50 text-teal-800"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function initialsFor(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return initials || "AD";
}

export function AdminShell({
  admin,
  children,
}: {
  admin: AdminIdentity;
  children: ReactNode;
}) {
  return (
    <AdminIdentityContext.Provider value={admin}>
      <div className="flex h-[calc(100svh-4rem)] w-full overflow-hidden bg-slate-50 text-slate-900">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex">
          <Link href="/admin" className="mb-9 flex items-center gap-3 px-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-teal-700 text-white">
              <HeartPulse className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-semibold tracking-tight">
                MediFlow
              </span>
              <span className="block text-xs text-slate-500">Admin workspace</span>
            </span>
          </Link>

          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Workspace
          </p>
          <AdminNavigation />

          <div className="mt-auto rounded-xl border border-teal-100 bg-teal-50/70 p-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-950">
              <Activity className="size-4 text-teal-700" aria-hidden="true" />
              Care operations
            </div>
            <p className="mt-1.5 text-xs leading-5 text-teal-900/75">
              Administrative data will appear here when the admin APIs are
              available.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="shrink-0 border-b border-slate-200 bg-white">
            <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-7">
              <div className="flex min-w-0 items-center gap-2 text-sm text-slate-500">
                <span className="lg:hidden">
                  <HeartPulse
                    className="size-5 text-teal-700"
                    aria-hidden="true"
                  />
                </span>
                <span className="hidden sm:inline">MediFlow</span>
                <ChevronRight className="hidden size-4 sm:inline" aria-hidden="true" />
                <span className="truncate font-medium text-slate-900">
                  Admin workspace
                </span>
              </div>
              <Link
                href="/admin/profile"
                className="flex min-w-0 items-center gap-2.5 rounded-full py-1 pl-2 pr-1 hover:bg-slate-50"
              >
                <span className="hidden max-w-48 truncate text-right text-sm font-medium text-slate-800 sm:block">
                  {admin.name || admin.email}
                </span>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-semibold text-teal-800">
                  {initialsFor(admin.name || admin.email)}
                </span>
                <span className="sr-only">Open admin profile</span>
              </Link>
            </div>
            <AdminNavigation mobile />
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AdminIdentityContext.Provider>
  );
}

export function useAdminIdentity() {
  const admin = useContext(AdminIdentityContext);

  if (!admin) {
    throw new Error("useAdminIdentity must be used inside AdminShell");
  }

  return admin;
}
