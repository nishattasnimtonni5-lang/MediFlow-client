"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  User,
  X,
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
import MediFlowLogo from "@/components/MediFlowLogo";
import { authClient } from "@/lib/auth-client";
import { dashboardHomeForRole, DASHBOARD_ROLE_LABELS, isDashboardRole } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/notifications/NotificationBell";

// ── toast helpers (no extra package needed) ──────────────────────────────────
let _toastContainer: HTMLDivElement | null = null;

function showToast(message: string, type: "success" | "error" = "success") {
  if (typeof window === "undefined") return;
  if (!_toastContainer) {
    _toastContainer = document.createElement("div");
    _toastContainer.setAttribute(
      "style",
      "position:fixed;bottom:1.25rem;right:1.25rem;z-index:9999;display:flex;flex-direction:column;gap:0.5rem;",
    );
    document.body.appendChild(_toastContainer);
  }
  const toast = document.createElement("div");
  const bg = type === "success" ? "#0d9488" : "#dc2626";
  toast.setAttribute(
    "style",
    `background:${bg};color:#fff;padding:0.6rem 1rem;border-radius:0.625rem;font-size:0.875rem;font-weight:500;box-shadow:0 4px 12px rgba(0,0,0,.15);transition:opacity 0.3s;`,
  );
  toast.setAttribute("role", "status");
  toast.textContent = message;
  _toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ── nav links (assignment-required names and targets) ────────────────────────
const navLinks = [
  { name: "Home", href: "/" },
  { name: "Find Specialists", href: "/specialists" },
  { name: "Clinics & Departments", href: "/departments" },
  { name: "How It Works", href: "/#how-it-works" },
  { name: "AI Health Assistant", href: "/dashboard/patient/ai-assistant" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [activeHash, setActiveHash] = useState<string>("");
  const pathname = usePathname();
  const signOutNavigation = useRef(false);

  const { data: session, isPending } = authClient.useSession();

  const isProtectedPath =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/doctor/dashboard" ||
    pathname.startsWith("/doctor/dashboard/") ||
    pathname === "/profile" ||
    pathname === "/blood-donors" ||
    pathname === "/saved-specialists" ||
    pathname === "/appointments" ||
    pathname.startsWith("/appointments/payment/");

  useEffect(() => {
    if (
      !signOutNavigation.current &&
      isProtectedPath &&
      !isPending &&
      !session
    ) {
      window.location.replace("/signin");
    }
  }, [isPending, isProtectedPath, session]);

  useEffect(() => {
    const syncActiveHash = () => setActiveHash(window.location.hash);
    window.addEventListener("hashchange", syncActiveHash);
    return () => window.removeEventListener("hashchange", syncActiveHash);
  }, []);

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted && isProtectedPath) {
        document.documentElement.style.visibility = "hidden";
        window.location.reload();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [isProtectedPath]);

  const userRole = (session?.user as { role?: string | null } | undefined)?.role;
  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isSignInRoute = pathname === "/signin";
  const dashboardHref = dashboardHomeForRole(userRole);
  const profileHref = "/profile";

  // human-readable role label for the badge
  const roleBadgeLabel = isDashboardRole(userRole)
    ? DASHBOARD_ROLE_LABELS[userRole]
    : null;

  // Doctor link in dropdown: "My Appointments" for patients, "Schedule Queue" for doctors
  const appointmentLink =
    userRole === "doctor"
      ? { href: "/dashboard/operator/schedule", label: "Schedule Queue" }
      : { href: "/appointments", label: "My Appointments" };

  const resolveNavHref = (href: string) =>
    href === "/dashboard/patient/ai-assistant" && userRole === "doctor"
      ? "/dashboard/operator/ai-assistant"
      : href;

  const isLinkActive = (href: string) => {
    if (href === "/#how-it-works") {
      return pathname === "/" && activeHash === "#how-it-works";
    }
    if (href === "/") {
      return pathname === "/" && activeHash !== "#how-it-works";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleNavClick = (href: string) => {
    setActiveHash(href === "/#how-it-works" ? "#how-it-works" : "");
    setOpen(false);
  };

  const handleSignOut = async () => {
    setOpen(false);
    signOutNavigation.current = true;
    try {
      const { error } = await authClient.signOut();
      showToast(
        error
          ? "Unable to confirm sign out. Please try again."
          : "You have been signed out successfully.",
        error ? "error" : "success",
      );
    } catch {
      showToast("Unable to confirm sign out. Please try again.", "error");
    }
    window.location.replace("/");
  };

  const userInitial =
    session?.user?.name?.charAt(0).toUpperCase() ||
    session?.user?.email?.charAt(0).toUpperCase() ||
    "P";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 shadow-xs backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div onClick={() => setActiveHash("")}>
          <MediFlowLogo />
        </div>

        {/* Desktop nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => {
            const href = resolveNavHref(link.href);
            const active = isLinkActive(href);
            const isAi = link.href.includes("ai-assistant");
            return (
              <Link
                key={link.name}
                href={href}
                onClick={() => handleNavClick(href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-teal-50 font-semibold text-teal-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-teal-700",
                )}
              >
                {isAi && <Bot className="size-4" aria-hidden="true" />}
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* DashboardShell owns the account control on dashboard routes. */}
        {!isDashboardRoute && (
        <div className="hidden items-center gap-3 lg:flex">
          {isPending ? (
            <div className="size-9 animate-pulse rounded-full bg-slate-100" aria-hidden="true" />
          ) : session && !isSignInRoute ? (
            <>
              <NotificationBell />
              <DropdownMenu>
              <DropdownMenuTrigger
                type="button"
                aria-label="Open account menu"
                className="inline-flex size-10 items-center justify-center rounded-full p-0 ring-2 ring-teal-100 transition-all hover:bg-teal-50 hover:ring-teal-300"
              >
                <Avatar className="size-9">
                  <AvatarImage src={session.user.image || undefined} alt={session.user.name || "User"} />
                  <AvatarFallback className="bg-teal-600 font-semibold text-white">
                    {userInitial}
                  </AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" sideOffset={8} className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="px-2 py-1.5">
                    <div className="flex flex-col gap-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {session.user.name || "User"}
                      </p>
                      {session.user.email && (
                        <p className="truncate text-xs font-normal text-slate-500">
                          {session.user.email}
                        </p>
                      )}
                      {/* ── Role badge ── */}
                      {roleBadgeLabel && (
                        <span className="mt-0.5 inline-flex w-fit items-center rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
                          {roleBadgeLabel}
                        </span>
                      )}
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuItem render={<Link href={dashboardHref} className="cursor-pointer" />}>
                    <LayoutDashboard className="size-4 text-teal-600" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href={profileHref} className="cursor-pointer" />}>
                    <User className="size-4 text-teal-600" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href={appointmentLink.href} className="cursor-pointer" />}>
                    <CalendarCheck className="size-4 text-teal-600" />
                    {appointmentLink.label}
                  </DropdownMenuItem>
                  {userRole === "patient" && (
                    <DropdownMenuItem render={<Link href="/dashboard/patient/ai-assistant" className="cursor-pointer" />}>
                      <Bot className="size-4 text-teal-600" />
                      AI Health Assistant
                    </DropdownMenuItem>
                  )}
                  {userRole === "doctor" && (
                    <DropdownMenuItem render={<Link href="/dashboard/operator/ai-assistant" className="cursor-pointer" />}>
                      <Bot className="size-4 text-teal-600" />
                      AI Health Assistant
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    className="cursor-pointer"
                    onClick={() => void handleSignOut()}
                  >
                    <LogOut className="size-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/signin"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-teal-600 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-700"
              >
                Register
              </Link>
            </div>
          )}
        </div>
        )}

        {/* Mobile hamburger */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 transition-colors hover:bg-slate-100 lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
          >
            {navLinks.map((link) => {
              const href = resolveNavHref(link.href);
              const active = isLinkActive(href);
              const isAi = link.href.includes("ai-assistant");
              return (
                <Link
                  key={link.name}
                  href={href}
                  onClick={() => handleNavClick(href)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-teal-50 font-semibold text-teal-700"
                      : "text-slate-700 hover:bg-slate-50 hover:text-teal-700",
                  )}
                >
                  {isAi && <Bot className="size-4" aria-hidden="true" />}
                  {link.name}
                </Link>
              );
            })}

            <div className="mt-3 border-t border-slate-200 pt-3">
              {session ? (
                <div className="flex flex-col gap-1">
                  {/* User info + role badge */}
                  {!isDashboardRoute && !isSignInRoute && (
                  <div className="mb-2 flex items-center gap-3 px-3 py-1.5">
                    <Avatar className="size-9 ring-2 ring-teal-100">
                      <AvatarImage src={session.user.image || undefined} alt={session.user.name || "User"} />
                      <AvatarFallback className="bg-teal-600 font-semibold text-white">
                        {userInitial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {session.user.name || "User"}
                      </p>
                      {roleBadgeLabel && (
                        <span className="inline-flex items-center rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
                          {roleBadgeLabel}
                        </span>
                      )}
                    </div>
                    <NotificationBell className="ml-auto" />
                  </div>
                  )}

                  <Link href={dashboardHref} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700">
                    <LayoutDashboard className="size-4 text-teal-600" />
                    Dashboard
                  </Link>
                  <Link href={profileHref} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700">
                    <User className="size-4 text-teal-600" />
                    Profile
                  </Link>
                  <Link href={appointmentLink.href} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700">
                    <CalendarCheck className="size-4 text-teal-600" />
                    {appointmentLink.label}
                  </Link>
                  {userRole === "patient" && (
                    <Link href="/dashboard/patient/ai-assistant" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700">
                      <Bot className="size-4 text-teal-600" />
                      AI Health Assistant
                    </Link>
                  )}
                  {userRole === "doctor" && (
                    <Link href="/dashboard/operator/ai-assistant" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700">
                      <Bot className="size-4 text-teal-600" />
                      AI Health Assistant
                    </Link>
                  )}
                  {userRole === "doctor" && (
                    <Link href="/specialists" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700">
                      <Stethoscope className="size-4 text-teal-600" />
                      Find Specialists
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    <LogOut className="size-4" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 px-1">
                  <Link href="/signin" onClick={() => setOpen(false)} className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
                    Login
                  </Link>
                  <Link href="/signup" onClick={() => setOpen(false)} className="inline-flex h-10 items-center justify-center rounded-lg bg-teal-600 px-4 text-sm font-medium text-white transition-colors hover:bg-teal-700">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
