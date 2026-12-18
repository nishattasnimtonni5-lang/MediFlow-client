import { Suspense, type ReactNode } from "react";
import {
  RoleDashboardAccess,
  RoleDashboardLoading,
} from "@/components/dashboard/role-dashboard-access";

export default function OperatorDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<RoleDashboardLoading />}>
      <RoleDashboardAccess role="doctor">{children}</RoleDashboardAccess>
    </Suspense>
  );
}
