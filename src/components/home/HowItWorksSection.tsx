import {
  CalendarClock,
  CreditCard,
  Search,
  Stethoscope,
} from "lucide-react";

const steps = [
  {
    step: "01",
    title: "Find Your Doctor",
    description:
      "Browse verified specialists by department, city, consultation fee, and patient ratings.",
    icon: Search,
  },
  {
    step: "02",
    title: "Pick Your Slot",
    description:
      "Choose a date and consultation time published by the specialist, in-clinic or online.",
    icon: CalendarClock,
  },
  {
    step: "03",
    title: "Instant Payment",
    description:
      "Confirm the visit with the consultation fee charged securely at the moment of booking.",
    icon: CreditCard,
  },
  {
    step: "04",
    title: "Get Consultation",
    description:
      "Attend your consultation and keep follow-up notes and prescriptions organized in MediFlow.",
    icon: Stethoscope,
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-20 border-y border-slate-200/70 bg-slate-50/80 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            How It Works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Four steps from search to consultation
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Find a doctor, pick a slot, pay instantly, and receive your
            consultation. MediFlow keeps every step clear and connected.
          </p>
        </div>
        <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-14 right-16 left-16 hidden h-px bg-slate-200 lg:block"
          />
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative flex flex-col items-start rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:border-teal-200 hover:shadow-md"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold tracking-wider text-emerald-700">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
