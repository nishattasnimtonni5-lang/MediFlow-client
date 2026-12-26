import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import SpecialistCatalog from "@/components/specialists/SpecialistCatalog";


export const metadata: Metadata = {
  title: "All Specialists | MediFlow",
  description:
    "Browse every verified MediFlow specialist with search, department, city, and consultation fee filters, then book instantly.",
};

function CatalogSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="h-32 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80" />
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-64 animate-pulse rounded-2xl border border-slate-200/80 bg-white/70"
          />
        ))}
      </div>
    </div>
  );
}

export default function SpecialistsPage(
  props: PageProps<"/specialists">,
) {
  return (
    <div className="flex flex-col bg-white text-slate-900">
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-teal-50/60 to-white py-8 sm:py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Specialist Directory
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              All MediFlow specialists
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Every registered medical specialist on MediFlow, verified by our
              medical operations team. Filter by department, city, and consultation
              fee, then book an available slot instantly.
            </p>
          </div>
          <Link
            href="/saved-specialists"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-teal-200 hover:bg-teal-50/60 hover:text-teal-800"
          >
            <Bookmark className="size-4" aria-hidden="true" />
            Saved specialists
          </Link>
        </div>
      </section>
      <Suspense fallback={<CatalogSkeleton />}>
        <SpecialistCatalog searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
