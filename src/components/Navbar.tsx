"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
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
import { dashboardHomeForRole } from "@/lib/dashboard";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Services", href: "/specialists" },
  { name: "Contact", href: "/contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [activeHash, setActiveHash] = useState<string>("");
  const pathname = usePathname();
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  const userRole = (
    session?.user as { role?: string | null } | undefined
  )?.role;
  const dashboardHref = dashboardHomeForRole(userRole);
  const profileHref = "/profile";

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
    if (href === "/#how-it-works") {
      setActiveHash("#how-it-works");
    } else {
      setActiveHash("");
    }
    setOpen(false);
  };

  const handleSignOut = async () => {
    try {
      await authClient.signOut();
    } catch {
      // Continue to the public site even if the local sign-out request fails.
    }
    router.push("/");
    router.refresh();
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

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {navLinks.map((link) => {
            const active = isLinkActive(link.href);
            return (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => handleNavClick(link.href)}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-teal-700"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isPending ? (
            <div
              className="size-9 animate-pulse rounded-full bg-slate-100"
              aria-hidden="true"
            />
          ) : session ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                type="button"
                aria-label="Open account menu"
                className="inline-flex size-10 items-center justify-center rounded-full p-0 ring-2 ring-teal-100 transition-all hover:bg-teal-50 hover:ring-teal-300"
              >
                <Avatar className="size-9">
                  <AvatarImage
                    src={session.user.image || undefined}
                    alt={session.user.name || "Patient"}
                  />
                  <AvatarFallback className="bg-teal-600 font-semibold text-white">
                    {userInitial}
                  </AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="px-2 py-1.5">
                    <div className="flex flex-col space-y-0.5">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {session.user.name || "Patient"}
                      </p>
                      {session.user.email && (
                        <p className="truncate text-xs font-normal text-slate-500">
                          {session.user.email}
                        </p>
                      )}
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    render={
                      <Link href={dashboardHref} className="cursor-pointer" />
                    }
                  >
                    <LayoutDashboard className="size-4 text-teal-600" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={
                      <Link href={profileHref} className="cursor-pointer" />
                    }
                  >
                    <User className="size-4 text-teal-600" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={
                      <Link href="/appointments" className="cursor-pointer" />
                    }
                  >
                    <CalendarCheck className="size-4 text-teal-600" />
                    My Appointments
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={
                      <Link href="/medical-records" className="cursor-pointer" />
                    }
                  >
                    <FileText className="size-4 text-teal-600" />
                    Medical Records
                  </DropdownMenuItem>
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
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/signin"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
              >
                Sign in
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

      {open && (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
          >
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => handleNavClick(link.href)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-teal-50 text-teal-700 font-semibold"
                      : "text-slate-700 hover:bg-slate-50 hover:text-teal-700"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            <div className="mt-3 border-t border-slate-200 pt-3">
              {session ? (
                <div className="flex flex-col gap-1">
                  <div className="mb-2 flex items-center gap-3 px-3 py-1.5">
                    <Avatar className="size-9 ring-2 ring-teal-100">
                      <AvatarImage
                        src={session.user.image || undefined}
                        alt={session.user.name || "Patient"}
                      />
                      <AvatarFallback className="bg-teal-600 font-semibold text-white">
                        {userInitial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {session.user.name || "Patient"}
                      </p>
                      {session.user.email && (
                        <p className="truncate text-xs text-slate-500">
                          {session.user.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <Link
                    href={dashboardHref}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
                  >
                    <LayoutDashboard className="size-4 text-teal-600" />
                    Dashboard
                  </Link>
                  <Link
                    href={profileHref}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
                  >
                    <User className="size-4 text-teal-600" />
                    Profile
                  </Link>
                  <Link
                    href="/appointments"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
                  >
                    <CalendarCheck className="size-4 text-teal-600" />
                    My Appointments
                  </Link>
                  <Link
                    href="/medical-records"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-700"
                  >
                    <FileText className="size-4 text-teal-600" />
                    Medical Records
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void handleSignOut();
                    }}
                    className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    <LogOut className="size-4" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 px-1">
                  <Link
                    href="/signin"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-teal-600 px-4 text-sm font-medium text-white transition-colors hover:bg-teal-700"
                  >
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
