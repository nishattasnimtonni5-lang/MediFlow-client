import { Suspense, type ReactNode } from "react";
import {
  RoleDashboardAccess,
  RoleDashboardLoading,
} from "@/components/dashboard/role-dashboard-access";

export default function PatientDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<RoleDashboardLoading />}>
      <RoleDashboardAccess role="patient">{children}</RoleDashboardAccess>
    </Suspense>
  );
}
