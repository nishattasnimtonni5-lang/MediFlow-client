import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { HeroSearch } from "@/components/home/HeroSearch";

const highlights = [
  { icon: Stethoscope, label: "Trusted Specialists" },
  { icon: CalendarCheck, label: "Seamless Booking" },
  { icon: ShieldCheck, label: "Private & Secure" },
];

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-white py-14 sm:py-20 lg:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-teal-50/70 via-teal-50/20 to-transparent"
      />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div className="flex flex-col items-start">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-800">
            <ShieldCheck className="size-4 text-teal-600" aria-hidden="true" />
            Modern Patient Healthcare Portal
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
            Your Health, <span className="text-teal-600">Our Priority.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Find trusted specialists, book appointments, and manage your
            healthcare journey with ease.
          </p>
          <HeroSearch />
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/specialists"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-teal-700 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              Find a Doctor
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/departments"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-800 shadow-xs transition-all duration-200 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <Building2 className="size-4 text-teal-600" aria-hidden="true" />
              Explore Departments
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-100 pt-6">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2 text-sm font-medium text-slate-600"
                >
                  <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="relative">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 shadow-sm sm:p-4">
            <Image
              src="/images/hero-healthcare.jpg"
              alt="MediFlow healthcare specialists reviewing digital patient care plans and appointment schedules"
              width={1024}
              height={768}
              priority
              className="h-auto w-full rounded-xl object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
