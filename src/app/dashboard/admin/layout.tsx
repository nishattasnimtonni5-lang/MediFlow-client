import { Suspense, type ReactNode } from "react";
import {
  RoleDashboardAccess,
  RoleDashboardLoading,
} from "@/components/dashboard/role-dashboard-access";

export default function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<RoleDashboardLoading />}>
      <RoleDashboardAccess role="admin">{children}</RoleDashboardAccess>
    </Suspense>
  );
}
