import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth, ensureMediFlowMongoConnection } from "@/lib/auth";
import {
  dashboardPathForRole,
  isDashboardRole,
  type DashboardRole,
} from "@/lib/dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export function RoleDashboardLoading() {
  return (
    <div className="flex h-[calc(100svh-4rem)] w-full items-center justify-center bg-slate-50 p-6">
      <div
        role="status"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600 shadow-sm"
      >
        Verifying your session...
      </div>
    </div>
  );
}

export async function RoleDashboardAccess({
  role,
  children,
}: {
  role: DashboardRole;
  children: ReactNode;
}) {
  await ensureMediFlowMongoConnection();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/signin");
  }

  if (!isDashboardRole(session.user.role)) {
    redirect("/signin");
  }

  if (session.user.role !== role) {
    redirect(dashboardPathForRole(session.user.role));
  }

  return (
    <DashboardShell
      role={role}
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      }}
    >
      {children}
    </DashboardShell>
  );
}
