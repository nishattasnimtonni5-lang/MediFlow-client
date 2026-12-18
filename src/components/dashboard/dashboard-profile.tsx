"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDashboardUser } from "@/components/dashboard/dashboard-shell";
import { DashboardPage, PageHeading } from "@/components/dashboard/dashboard-ui";
import {
  DASHBOARD_ROLE_LABELS,
  DASHBOARD_WORKSPACE_LABELS,
  dashboardPathForRole,
  type DashboardRole,
} from "@/lib/dashboard";

const PROFILE_CONTENT: Record<
  DashboardRole,
  { description: string; roleDetail: string; note: string }
> = {
  patient: {
    description:
      "Your patient account details from the active MediFlow session.",
    roleDetail: "Patient account — verified on the server",
    note: "Additional patient health profile fields require a patient profile API. Only verified session identity is shown here.",
  },
  doctor: {
    description:
      "Your specialist account identity from the active MediFlow session.",
    roleDetail: "Specialist / Operator account — verified on the server",
    note: "Professional doctor profile fields such as specialization, qualifications, hospital, and consultation fee require a doctor profile API. Only verified session identity is shown here.",
  },
  admin: {
    description:
      "Your administrator identity from the active MediFlow session.",
    roleDetail: "Administrator account — verified on the server",
    note: "Administrator identity is read from the authenticated session on the server. Sensitive actions still require backend authorization.",
  },
};

function initialsFor(name: string, email: string) {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

export function DashboardProfile() {
  const user = useDashboardUser();
  const content = PROFILE_CONTENT[user.role];
  const dashboardHref = dashboardPathForRole(user.role);

  return (
    <DashboardPage>
      <PageHeading
        eyebrow="Account"
        title="Profile"
        description={content.description}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="gap-0 shadow-xs">
          <CardHeader className="border-b">
            <div className="flex items-center gap-4">
              <Avatar className="size-14">
                <AvatarImage
                  src={user.image || undefined}
                  alt={user.name || "Account"}
                />
                <AvatarFallback className="bg-teal-600 text-base font-semibold text-white">
                  {initialsFor(user.name, user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <CardTitle className="truncate text-xl">
                  {user.name || "MediFlow user"}
                </CardTitle>
                <CardDescription className="mt-1">
                  {DASHBOARD_ROLE_LABELS[user.role]} account
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <div className="flex items-start gap-3">
              <UserRound
                className="mt-0.5 size-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Full name
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {user.name || "Not provided"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail
                className="mt-0.5 size-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Email address
                </p>
                <p className="mt-1 break-all text-sm font-medium text-slate-900">
                  {user.email}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BadgeCheck
                className="mt-0.5 size-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Account role
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {content.roleDetail}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="gap-0 shadow-xs">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck
                  className="size-4 text-teal-600"
                  aria-hidden="true"
                />
                Session and access
              </CardTitle>
              <CardDescription>
                How this account is authenticated for the{" "}
                {DASHBOARD_WORKSPACE_LABELS[user.role].toLowerCase()}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="flex items-start gap-3 rounded-lg bg-emerald-50 p-3 text-emerald-900">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">
                  Session verified on the server
                </p>
              </div>
              <div className="flex items-start gap-3 text-sm text-slate-600">
                <LockKeyhole
                  className="mt-0.5 size-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <p className="leading-6">{content.note}</p>
              </div>
            </CardContent>
          </Card>

          <Link
            href={dashboardHref}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to dashboard
          </Link>
        </div>
      </div>
    </DashboardPage>
  );
}
