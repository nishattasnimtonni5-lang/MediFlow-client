"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShieldCheck,
  Star,
  Stethoscope,
  Users,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublicDoctor } from "@/lib/doctors";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface TrustMetric {
  value: string;
  label: string;
}

interface HeroPanelProps {
  doctors: PublicDoctor[];
  metrics: TrustMetric[];
}

// ---------------------------------------------------------------------------
// Tab IDs
// ---------------------------------------------------------------------------

type TabId = "doctors" | "ai-triage" | "trust";

const TABS: { id: TabId; label: string }[] = [
  { id: "doctors", label: "Live Doctors" },
  { id: "ai-triage", label: "Quick AI Triage" },
  { id: "trust", label: "Trust Metrics" },
];

// ---------------------------------------------------------------------------
// Doctor mini-card inside the panel
// ---------------------------------------------------------------------------

function PanelDoctorCard({ doctor }: { doctor: PublicDoctor }) {
  const initials = doctor.name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "DR";

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-xs">
      {/* Avatar */}
      <div className="relative size-11 shrink-0 overflow-hidden rounded-full border border-slate-100 bg-teal-50">
        {doctor.profileImage ? (
          <Image
            src={doctor.profileImage}
            alt={doctor.name}
            fill
            sizes="44px"
            className="object-cover object-top"
          />
        ) : (
          <span className="flex size-full items-center justify-center text-xs font-bold text-teal-700">
            {initials}
          </span>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">
          {doctor.name}
        </p>
        <p className="truncate text-xs text-slate-500">
          {[doctor.specialization, doctor.city || doctor.hospital]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {doctor.consultationFee > 0 && (
          <p className="mt-0.5 text-xs font-medium text-teal-700">
            ৳{doctor.consultationFee.toLocaleString("en-US")} / visit
          </p>
        )}
      </div>

      {/* Rating + Book */}
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {doctor.rating > 0 && (
          <span className="flex items-center gap-0.5 text-xs font-semibold text-amber-500">
            <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
            {doctor.rating.toFixed(1)}
          </span>
        )}
        <Link
          href={`/appointments/book?doctorId=${encodeURIComponent(doctor.doctorId)}`}
          className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-teal-700"
        >
          Book Slot
          <ArrowRight className="size-3" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab content panels
// ---------------------------------------------------------------------------

function LiveDoctorsTab({ doctors }: { doctors: PublicDoctor[] }) {
  const [index, setIndex] = useState(0);
  const visible = doctors.slice(index, index + 1);
  const canPrev = index > 0;
  const canNext = index < doctors.length - 1;

  if (doctors.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center text-sm text-slate-500">
        <Stethoscope className="size-8 text-teal-300" aria-hidden="true" />
        No verified specialists listed yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {visible.map((doc) => (
        <PanelDoctorCard key={doc.id} doctor={doc} />
      ))}

      {/* Carousel controls */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={!canPrev}
          aria-label="Previous doctor"
          className="flex size-7 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="text-xs text-slate-400">
          {index + 1} of {doctors.length}
        </span>
        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(doctors.length - 1, i + 1))}
          disabled={!canNext}
          aria-label="Next doctor"
          className="flex size-7 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

function AiTriageTab() {
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Bot className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Unsure which specialist?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Describe your symptoms to our AI and get an instant department
              suggestion and specialist shortlist.
            </p>
          </div>
        </div>
      </div>

      {/* Quick symptom examples */}
      {[
        "Chest pain or shortness of breath",
        "Skin rash or persistent itching",
        "Frequent headaches or dizziness",
      ].map((prompt) => (
        <Link
          key={prompt}
          href="/dashboard/patient/ai-assistant"
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-200 hover:bg-teal-50/60 hover:text-teal-900"
        >
          <span>{prompt}</span>
          <Zap className="size-3.5 shrink-0 text-teal-600" aria-hidden="true" />
        </Link>
      ))}

      <Link
        href="/dashboard/patient/ai-assistant"
        className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
      >
        <Bot className="size-4" aria-hidden="true" />
        Open AI Health Assistant
      </Link>
    </div>
  );
}

function TrustMetricsTab({ metrics }: { metrics: TrustMetric[] }) {
  const icons = [ShieldCheck, Users, Heart, Star];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {metrics.map((m, i) => {
          const Icon = icons[i % icons.length];
          return (
            <div
              key={m.label}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 py-4 text-center"
            >
              <Icon className="size-5 text-teal-600" aria-hidden="true" />
              <span className="text-lg font-bold text-slate-900">{m.value}</span>
              <span className="text-xs text-slate-500">{m.label}</span>
            </div>
          );
        })}
      </div>
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
        <ShieldCheck className="mb-1 inline size-4 text-emerald-600" aria-hidden="true" />{" "}
        All statistics are sourced live from the MediFlow platform database.
        No figures are fabricated.
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main exported panel
// ---------------------------------------------------------------------------

export function HeroPanel({ doctors, metrics }: HeroPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>("doctors");

  return (
    <div className="overflow-hidden rounded-2xl border border-teal-100/80 bg-white shadow-xl shadow-slate-900/10 ring-1 ring-white/80">
      {/* Panel header */}
      <div className="flex items-center justify-between gap-2 border-b border-teal-100/80 bg-gradient-to-r from-teal-50/90 via-white to-cyan-50/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className="size-2 animate-pulse rounded-full bg-emerald-500 ring-4 ring-emerald-100"
            aria-hidden="true"
          />
          <span className="text-xs font-semibold uppercase tracking-widest text-teal-700">
            Live Telehealth Ecosystem
          </span>
        </div>
        <Heart className="size-4 text-teal-400" aria-hidden="true" />
      </div>

      <div className="px-4 pb-2 pt-3">
        <h2 className="text-base font-bold text-slate-900">
          Instant Care Coordination
        </h2>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Care coordination panels"
        className="flex gap-1 border-b border-slate-200 px-4 pb-0"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`panel-tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-content-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "relative -mb-px whitespace-nowrap pb-2.5 pt-1 text-xs font-medium transition-colors",
              activeTab === tab.id
                ? "border-b-2 border-teal-600 text-teal-700"
                : "text-slate-500 hover:text-slate-800",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-4">
        <div
          role="tabpanel"
          id={`panel-content-${activeTab}`}
          aria-labelledby={`panel-tab-${activeTab}`}
        >
          {activeTab === "doctors" && <LiveDoctorsTab doctors={doctors} />}
          {activeTab === "ai-triage" && <AiTriageTab />}
          {activeTab === "trust" && <TrustMetricsTab metrics={metrics} />}
        </div>
      </div>

      {/* Join CTA */}
      <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-800">
              Are you a licensed specialist?
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Manage daily slots, patient queues & digital prescriptions.
            </p>
          </div>
          <Link
            href="/signup"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-teal-700"
          >
            Join Now
            <CalendarPlus className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
