"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BadgeCheck,
  Bot,
  Bookmark,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  CreditCard,
  FileText,
  HeartPulse,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import {
  DASHBOARD_ROLE_LABELS,
  DASHBOARD_WORKSPACE_LABELS,
  dashboardPathForRole,
  type DashboardRole,
} from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/notifications/NotificationBell";

export interface DashboardUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

interface DashboardIdentity extends DashboardUser {
  role: DashboardRole;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAVIGATION: Record<DashboardRole, NavItem[]> = {
  patient: [
    {
      href: "/dashboard/patient",
      label: "Dashboard",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: "/dashboard/patient/appointments",
      label: "My Appointments",
      icon: CalendarDays,
    },
    {
      href: "/dashboard/patient/queue",
      label: "Live Queue",
      icon: ListOrdered,
    },
    {
      href: "/dashboard/patient/saved-specialists",
      label: "Saved Specialists",
      icon: Bookmark,
    },
    {
      href: "/dashboard/patient/ai-assistant",
      label: "AI Health Assistant",
      icon: Bot,
    },
    {
      href: "/dashboard/patient/prescriptions",
      label: "Prescriptions",
      icon: Pill,
    },
    {
      href: "/dashboard/patient/payments",
      label: "Payment History",
      icon: CreditCard,
    },
    {
      href: "/dashboard/patient/profile",
      label: "Profile",
      icon: UserRound,
    },
  ],
  doctor: [
    {
      href: "/dashboard/operator",
      label: "Dashboard",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: "/dashboard/operator/queue",
      label: "Queue Management",
      icon: ListOrdered,
    },
    {
      href: "/dashboard/operator/schedule",
      label: "Manage Schedule & Slots",
      icon: CalendarClock,
    },
    {
      href: "/dashboard/operator/patients",
      label: "My Patients",
      icon: UsersRound,
    },
    {
      href: "/dashboard/operator/prescriptions",
      label: "Prescriptions",
      icon: FileText,
    },
    {
      href: "/dashboard/operator/ai-assistant",
      label: "AI Health Assistant",
      icon: Bot,
    },
    {
      href: "/dashboard/operator/analytics",
      label: "Analytics & Earnings",
      icon: BarChart3,
    },
    {
      href: "/dashboard/operator/profile",
      label: "Profile",
      icon: UserRound,
    },
  ],
  admin: [
    {
      href: "/dashboard/admin",
      label: "Dashboard",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: "/dashboard/admin/doctors",
      label: "Doctor Management",
      icon: Stethoscope,
    },
    {
      href: "/dashboard/admin/patients",
      label: "Patient Management",
      icon: UsersRound,
    },
    {
      href: "/dashboard/admin/appointments",
      label: "Appointments",
      icon: CalendarDays,
    },
    {
      href: "/dashboard/admin/verification",
      label: "Doctor Verification",
      icon: BadgeCheck,
    },
    {
      href: "/dashboard/admin/transactions",
      label: "Transaction Audit",
      icon: ReceiptText,
    },
    {
      href: "/dashboard/admin/analytics",
      label: "Analytics",
      icon: BarChart3,
    },
    {
      href: "/dashboard/admin/profile",
      label: "Profile",
      icon: UserRound,
    },
  ],
};

const DashboardIdentityContext = createContext<DashboardIdentity | null>(null);

export function useDashboardUser() {
  const identity = useContext(DashboardIdentityContext);

  if (!identity) {
    throw new Error("useDashboardUser must be used inside DashboardShell");
  }

  return identity;
}

function initialsFor(name?: string | null, email?: string | null) {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

function isActivePath(item: NavItem, pathname: string) {
  if (item.exact) {
    return pathname === item.href;
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function SidebarBrand({
  workspaceLabel,
  dashboardHref,
  collapsed = false,
  onNavigate,
  showClose = false,
  onClose,
}: {
  workspaceLabel: string;
  dashboardHref: string;
  collapsed?: boolean;
  onNavigate?: () => void;
  showClose?: boolean;
  onClose?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex h-16 shrink-0 items-center border-b border-slate-200",
        collapsed ? "justify-center px-2" : "justify-between gap-2 px-4",
      )}
    >
      <Link
        href={dashboardHref}
        onClick={onNavigate}
        className="flex min-w-0 items-center gap-3"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
          <HeartPulse className="size-5" aria-hidden="true" />
        </span>
        {!collapsed && (
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-tight text-slate-950">
              MediFlow
            </span>
            <span className="block truncate text-xs text-slate-500">
              {workspaceLabel}
            </span>
          </span>
        )}
      </Link>
      {showClose && !collapsed && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function SidebarNavigation({
  items,
  pathname,
  collapsed = false,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav
      aria-label="Dashboard navigation"
      className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
    >
      {items.map((item) => {
        const active = isActivePath(item, pathname);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg py-2.5 text-sm font-medium transition-colors",
              collapsed ? "justify-center px-0" : "px-3",
              active
                ? "bg-teal-50 text-teal-800"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
            )}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-teal-600"
              />
            )}
            <Icon
              className={cn(
                "size-4 shrink-0",
                active
                  ? "text-teal-700"
                  : "text-slate-400 group-hover:text-slate-600",
              )}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarUser({
  user,
  role,
  profileHref,
  collapsed = false,
  onNavigate,
}: {
  user: DashboardUser;
  role: DashboardRole;
  profileHref: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="border-t border-slate-200 p-3">
      <Link
        href={profileHref}
        onClick={onNavigate}
        title={collapsed ? user.name || user.email : undefined}
        className={cn(
          "flex items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-slate-50",
          collapsed && "justify-center p-0",
        )}
      >
        {collapsed ? (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <UserRound className="size-4" aria-hidden="true" />
          </span>
        ) : (
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-slate-900">
              {user.name || user.email}
            </span>
            <span className="block truncate text-xs text-slate-500">
              {user.email}
            </span>
          </span>
        )}
      </Link>
      {!collapsed && (
        <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-2 text-xs font-medium text-teal-800">
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
          {DASHBOARD_ROLE_LABELS[role]} account
        </div>
      )}
    </div>
  );
}

export function DashboardShell({
  role,
  user,
  children,
}: {
  role: DashboardRole;
  user: DashboardUser;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const navItems = NAVIGATION[role];
  const activeItem = navItems.find((item) => isActivePath(item, pathname));
  const dashboardHref = dashboardPathForRole(role);
  const profileHref = `${dashboardHref}/profile`;
  const workspaceLabel = DASHBOARD_WORKSPACE_LABELS[role];

  async function handleSignOut() {
    try {
      await authClient.signOut();
    } catch {
      // Continue to sign-in even if the local sign-out request fails.
    }
    window.location.replace("/signin");
  }

  return (
    <DashboardIdentityContext.Provider value={{ ...user, role }}>
      <div className="flex h-[calc(100svh-4rem)] w-full overflow-hidden bg-slate-50 text-slate-900">
        <aside
          className={cn(
            "hidden shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex",
            collapsed ? "w-[4.75rem]" : "w-64",
          )}
        >
          <SidebarBrand
            workspaceLabel={workspaceLabel}
            dashboardHref={dashboardHref}
            collapsed={collapsed}
          />
          <SidebarNavigation
            items={navItems}
            pathname={pathname}
            collapsed={collapsed}
          />
          <SidebarUser
            user={user}
            role={role}
            profileHref={profileHref}
            collapsed={collapsed}
          />
        </aside>

        {mobileOpen && (
          <>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-x-0 bottom-0 top-16 z-40 bg-slate-900/40 lg:hidden"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${DASHBOARD_ROLE_LABELS[role]} navigation`}
              className="fixed bottom-0 left-0 top-16 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl lg:hidden"
            >
              <SidebarBrand
                workspaceLabel={workspaceLabel}
                dashboardHref={dashboardHref}
                onNavigate={() => setMobileOpen(false)}
                showClose
                onClose={() => setMobileOpen(false)}
              />
              <SidebarNavigation
                items={navItems}
                pathname={pathname}
                onNavigate={() => setMobileOpen(false)}
              />
              <SidebarUser
                user={user}
                role={role}
                profileHref={profileHref}
                onNavigate={() => setMobileOpen(false)}
              />
            </div>
          </>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open dashboard navigation"
                className="inline-flex size-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 lg:hidden"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((value) => !value)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="hidden size-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 lg:inline-flex"
              >
                {collapsed ? (
                  <PanelLeftOpen className="size-5" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="size-5" aria-hidden="true" />
                )}
              </button>

              <div className="hidden min-w-0 items-center gap-2 text-sm text-slate-500 sm:flex">
                <span className="font-medium text-slate-800">
                  {workspaceLabel}
                </span>
                <ChevronRight
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-slate-900">
                  {activeItem?.label ?? "Dashboard"}
                </span>
              </div>
              <span className="truncate text-sm font-semibold text-slate-900 sm:hidden">
                {activeItem?.label ?? "Dashboard"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger
                  type="button"
                  aria-label="Open dashboard account menu"
                  className="inline-flex size-10 items-center justify-center rounded-full ring-2 ring-teal-100 transition-colors hover:bg-teal-50 hover:ring-teal-300"
                >
                  <Avatar className="size-9">
                    <AvatarImage
                      src={user.image || undefined}
                      alt={user.name || "Account"}
                    />
                    <AvatarFallback className="bg-teal-600 text-xs font-semibold text-white">
                      {initialsFor(user.name, user.email)}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-56"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="px-2 py-1.5">
                      <div className="flex flex-col space-y-0.5">
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {user.name || "MediFlow user"}
                        </span>
                        <span className="truncate text-xs font-normal text-slate-500">
                          {user.email}
                        </span>
                        <span className="text-xs font-normal text-slate-500">
                          {DASHBOARD_ROLE_LABELS[role]} account
                        </span>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    render={
                      <Link href={profileHref} className="cursor-pointer" />
                    }
                  >
                    <UserRound className="size-4 text-teal-600" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => void handleSignOut()}
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </DashboardIdentityContext.Provider>
  );
}
