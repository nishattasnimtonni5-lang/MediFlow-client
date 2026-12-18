import { Suspense } from "react";
import type { Metadata } from "next";
import DepartmentCatalog from "@/components/departments/DepartmentCatalog";

export const metadata: Metadata = {
  title: "Clinics & Departments | MediFlow",
  description:
    "Browse MediFlow clinical departments and find verified specialists in cardiology, neurology, pediatrics, dermatology, orthopedics, and general medicine.",
};

function DepartmentsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-52 animate-pulse rounded-2xl border border-slate-200/80 bg-white/70"
          />
        ))}
      </div>
    </div>
  );
}

export default function DepartmentsPage() {
  return (
    <div className="flex flex-col bg-white text-slate-900">
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-teal-50/60 to-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            Clinics & Departments
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Browse care by department
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Each card shows how many verified specialists currently accept
            MediFlow bookings in that department. Specialist counts update live
            from the platform database.
          </p>
        </div>
      </section>
      <Suspense fallback={<DepartmentsSkeleton />}>
        <DepartmentCatalog />
      </Suspense>
    </div>
  );
}
