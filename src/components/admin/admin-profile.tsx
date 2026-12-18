"use client";

import { BadgeCheck, Mail, ShieldCheck, UserRound } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAdminIdentity } from "@/components/admin/admin-shell";

export function AdminProfileContent() {
  const admin = useAdminIdentity();

  return (
    <>
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
          Account
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          Admin profile
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Your account information from the active MediFlow session.
        </p>
      </div>

      <Card className="max-w-3xl border-slate-200 bg-white shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-5">
          <div className="flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
              <UserRound className="size-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <CardTitle className="truncate text-xl">
                {admin.name || "MediFlow administrator"}
              </CardTitle>
              <CardDescription className="mt-1">
                Administrator account
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 size-4 text-slate-400" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Email address
              </p>
              <p className="mt-1 break-all text-sm font-medium text-slate-900">
                {admin.email}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 size-4 text-slate-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Account role
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-900">
                <BadgeCheck
                  className="size-4 text-emerald-600"
                  aria-hidden="true"
                />
                Admin — verified on the server
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
