import { Suspense } from "react";
import HeroSection from "@/components/home/HeroSection";
import FeaturedSpecialistsSection from "@/components/home/FeaturedSpecialistsSection";
import SpecialtiesSection from "@/components/home/SpecialtiesSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import QuickAccessSection from "@/components/home/QuickAccessSection";
import TrustSection from "@/components/home/TrustSection";

function SectionSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <section
      aria-hidden="true"
      className="border-y border-slate-200/70 bg-slate-50/80 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto h-9 w-56 max-w-full animate-pulse rounded-lg bg-slate-200/80" />
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="h-72 animate-pulse rounded-lg border border-slate-200/80 bg-white/70"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="flex flex-col bg-white text-slate-900">
      <HeroSection />
      <Suspense fallback={<SectionSkeleton />}>
        <FeaturedSpecialistsSection />
      </Suspense>
      <SpecialtiesSection />
      <HowItWorksSection />
      <Suspense
        fallback={
          <section
            aria-hidden="true"
            className="bg-white py-16 sm:py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-24 animate-pulse rounded-2xl border border-slate-200/80 bg-slate-100/80"
                  />
                ))}
              </div>
            </div>
          </section>
        }
      >
        <TrustSection />
      </Suspense>
      <QuickAccessSection />
    </div>
  );
}
