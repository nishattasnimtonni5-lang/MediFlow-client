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
  "ENT",
  "Gynecology",
  "Internal Medicine",
  "Ophthalmology",
  "Psychiatry",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export function departmentHref(department: string): string {
  return `/specialists?specialty=${encodeURIComponent(department.toLowerCase())}`;
}

/**
 * Static department images stored in public/images/departments/.
 * Values are relative to the site root so they can be passed to next/image src
 * or used as plain <img> src attributes without any additional resolution.
 */
export const DEPARTMENT_IMAGES: Record<Department, string> = {
  Cardiology: "/images/departments/cardiology.jpg",
  Neurology: "/images/departments/Neurology-1024x574.jpeg",
  Pediatrics: "/images/departments/pediatrics.jpg",
  Dermatology: "/images/departments/dermatology.jpg",
  Orthopedics: "/images/departments/orthopedics.jpg",
  "General Medicine": "/images/departments/general medicine.jpg",
  ENT: "/images/departments/ent.jpg",
  Gynecology: "/images/departments/gynocology.jpg",
  "Internal Medicine": "/images/departments/internal medicine.jpg",
  Ophthalmology: "/images/departments/ophthalmology.jpg",
  Psychiatry: "/images/departments/psyciatry.jpg",
};
