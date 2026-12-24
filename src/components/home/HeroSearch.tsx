"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search, Stethoscope } from "lucide-react";
import { DEPARTMENTS } from "@/lib/departments";

/**
 * Quick specialist lookup from the hero banner. The search submits to the
 * All Specialists catalog so results, filters, and booking links stay in one
 * place. City options come from the cities stored on verified doctor profiles.
 */
export function HeroSearch({ cities = [] }: { cities?: string[] }) {
  const router = useRouter();
  const [specialty, setSpecialty] = useState("");
  const [city, setCity] = useState("");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (specialty) {
      params.set("specialty", specialty);
    }
    if (city.trim()) {
      params.set("city", city.trim());
    }
    const query = params.toString();
    router.push(query ? `/specialists?${query}` : "/specialists");
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Find a specialist"
      className="w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-md shadow-slate-200/60 sm:p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
        <label className="sr-only" htmlFor="hero-specialty">
          Specialty
        </label>
        <div className="relative">
          <Stethoscope
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <select
            id="hero-specialty"
            value={specialty}
            onChange={(event) => setSpecialty(event.target.value)}
            className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-sm font-medium text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          >
            <option value="">Any specialty</option>
            {DEPARTMENTS.map((department) => (
              <option key={department} value={department.toLowerCase()}>
                {department}
              </option>
            ))}
          </select>
        </div>
        <label className="sr-only" htmlFor="hero-city">
          City
        </label>
        <div className="relative">
          <MapPin
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <select
            id="hero-city"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-sm font-medium text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          >
            <option value="">Any city</option>
            {cities.map((cityName) => (
              <option key={cityName} value={cityName}>
                {cityName}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <Search className="size-4" aria-hidden="true" />
          Search
        </button>
      </div>
      <p className="mt-2.5 px-1 text-xs text-slate-500">
        Search verified specialists by medical department and city.
      </p>
    </form>
  );
}
