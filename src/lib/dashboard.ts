export type DashboardRole = "patient" | "doctor" | "admin";

export const DASHBOARD_ROLE_LABELS: Record<DashboardRole, string> = {
  patient: "Patient",
  doctor: "Specialist / Operator",
  admin: "Administrator",
};

export const DASHBOARD_WORKSPACE_LABELS: Record<DashboardRole, string> = {
  patient: "Patient workspace",
  doctor: "Specialist workspace",
  admin: "Admin workspace",
};

export function isDashboardRole(role: unknown): role is DashboardRole {
  return role === "patient" || role === "doctor" || role === "admin";
}

export function dashboardPathForRole(role?: string | null): string {
  if (role === "patient") {
    return "/dashboard/patient";
  }

  if (role === "doctor") {
    return "/dashboard/operator";
  }

  if (role === "admin") {
    return "/dashboard/admin";
  }

  return "/";
}

export function dashboardHomeForRole(role?: string | null): string {
  const path = dashboardPathForRole(role);
  return path === "/" ? "/dashboard/patient" : path;
}
