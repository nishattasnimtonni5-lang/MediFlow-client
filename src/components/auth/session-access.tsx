import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, ensureMediFlowMongoConnection } from "@/lib/auth";
import {
  dashboardPathForRole,
  isDashboardRole,
  type DashboardRole,
} from "@/lib/dashboard";

export async function SessionAccess({
  children,
  role,
}: {
  children: ReactNode;
  role?: DashboardRole;
}) {
  await ensureMediFlowMongoConnection();
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session || !isDashboardRole(session.user.role)) {
    redirect("/signin");
  }

  if (role && session.user.role !== role) {
    redirect(dashboardPathForRole(session.user.role));
  }

  return children;
}

export function SessionAccessLoading() {
  return (
    <div className="flex min-h-64 items-center justify-center px-6 py-12">
      <div
        role="status"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600 shadow-sm"
      >
        Verifying your session...
      </div>
    </div>
  );
}
