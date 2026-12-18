import type { Metadata } from "next";
import { Clock, LifeBuoy, Mail, MapPin, Phone, Siren } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Contact & Support | MediFlow",
  description:
    "Reach the MediFlow support desk, view hotlines and emergency guidance, find our support center on the map, and submit a tracked support ticket.",
};

const SUPPORT_LINES = [
  {
    label: "Patient support hotline",
    value: "+880 2 5566 7788",
    detail: "Booking, account, and platform questions",
    icon: LifeBuoy,
  },
  {
    label: "Email support",
    value: "support@mediflow.health",
    detail: "Replies within one business day",
    icon: Mail,
  },
  {
    label: "Support desk hours",
    value: "Every day, 9:00 AM – 9:00 PM",
    detail: "Tickets submitted outside hours are queued first thing next day",
    icon: Clock,
  },
];

export default function ContactPage() {
  return (
    <div className="flex flex-col bg-white text-slate-900">
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-teal-50/60 to-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            Contact & Support
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Talk to the MediFlow team
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Submit a support ticket for anything our team can help with, use the
            hotlines for time-sensitive booking issues, or call emergency
            services immediately for urgent medical situations.
          </p>
        </div>
      </section>

      <section aria-label="Support channels" className="py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <h2 className="text-xl font-semibold text-slate-900">
              Send us a support ticket
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every submission is tracked end to end, and you receive a ticket
              reference you can quote in follow-ups.
            </p>
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
              <ContactForm />
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="space-y-4">
              {SUPPORT_LINES.map((line) => {
                const Icon = line.icon;
                return (
                  <div
                    key={line.label}
                    className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 shadow-xs"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {line.label}
                      </p>
                      <p className="mt-1 text-base font-semibold break-words text-slate-900">
                        {line.value}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {line.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div className="flex items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 shadow-xs">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                  <Siren className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                    Emergency helpline
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-base font-semibold text-red-800">
                    <Phone className="size-4" aria-hidden="true" />
                    999 (national emergency)
                  </p>
                  <p className="mt-1 text-sm leading-6 text-red-900/80">
                    MediFlow is not an emergency service. For chest pain,
                    breathing difficulty, heavy bleeding, or any urgent medical
                    situation, call emergency services or go to the nearest
                    emergency department immediately.
                  </p>
                </div>
              </div>
              <p className="px-1 text-xs leading-5 text-slate-400">
                Hotline numbers shown here are representative MediFlow desk
                contacts for this deployment.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="support-center-heading"
        className="border-t border-slate-200/70 bg-slate-50/80 py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            id="support-center-heading"
            className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            <MapPin className="size-6 text-teal-600" aria-hidden="true" />
            MediFlow support center
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Visit the patient support desk for in-person booking assistance
            during desk hours.
          </p>
          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 shadow-xs">
            <iframe
              title="Map of the MediFlow support center area"
              src="https://www.openstreetmap.org/export/embed.html?bbox=90.3667%2C23.7236%2C90.4167%2C23.7836&layer=mapnik&marker=23.7536%2C90.3917"
              className="h-80 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
