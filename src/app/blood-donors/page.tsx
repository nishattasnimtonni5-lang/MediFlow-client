import { Suspense } from "react";
import type { Metadata } from "next";
import { HeartPulse, MapPin, Phone, ShieldCheck } from "lucide-react";
import {
  SessionAccess,
  SessionAccessLoading,
} from "@/components/auth/session-access";
import { BloodDonorFinder } from "@/components/blood-donors/BloodDonorFinder";

export const metadata: Metadata = {
  title: "Emergency Blood Donor Finder | MediFlow",
  description:
    "Find consented MediFlow blood donors by blood group, district, city or area. Contact details are available only to signed-in users.",
};

export default function BloodDonorsPage() {
  return (
    <Suspense fallback={<SessionAccessLoading />}>
      <SessionAccess>
        <div className="min-h-[70vh] bg-slate-50 text-slate-900">
          <section className="relative overflow-hidden border-b border-rose-100 bg-gradient-to-br from-rose-50 via-white to-teal-50">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-rose-100/60 blur-3xl"
            />
            <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
              <div className="max-w-3xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-rose-700 ring-1 ring-rose-200">
                  <HeartPulse className="size-3.5" aria-hidden="true" />
                  Emergency Blood Donor Finder
                </span>
                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                  Find an available blood donor nearby
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  Search consented MediFlow blood donors by blood group,
                  district, city or area. Contact details are shown only to
                  signed-in users, and only for donors who are currently marked
                  Available.
                </p>
                <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium text-slate-700">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 ring-1 ring-slate-200">
                    <ShieldCheck
                      className="size-3.5 text-teal-600"
                      aria-hidden="true"
                    />
                    Signed-in access only
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 ring-1 ring-slate-200">
                    <MapPin
                      className="size-3.5 text-rose-600"
                      aria-hidden="true"
                    />
                    District and area filters
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 ring-1 ring-slate-200">
                    <Phone
                      className="size-3.5 text-teal-600"
                      aria-hidden="true"
                    />
                    Consented, currently available donors
                  </span>
                </div>
              </div>
            </div>
          </section>

          <BloodDonorFinder />
        </div>
      </SessionAccess>
    </Suspense>
  );
}
