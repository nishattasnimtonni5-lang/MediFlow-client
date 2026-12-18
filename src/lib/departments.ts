/**
 * Canonical MediFlow clinical departments. Kept free of server-only imports so
 * both client components and server data access can share it.
 */
export const DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export function departmentHref(department: string): string {
  return `/specialists?specialty=${encodeURIComponent(department.toLowerCase())}`;
}
