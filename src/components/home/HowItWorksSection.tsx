import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarClock,
  CreditCard,
  HeartPulse,
  Search,
  Star,
  Stethoscope,
  UserPlus,
  Video,
} from "lucide-react";

const steps = [
  {
    step: "01",
    title: "Create Your Account",
    description:
      "Sign up free as a patient. Your profile keeps your bookings, prescriptions, and payment history in one secure place.",
    icon: UserPlus,
  },
  {
    step: "02",
    title: "Find Your Specialist",
    description:
      "Search by name, department, city, or consultation fee. Compare ratings and experience, then save your favourites.",
    icon: Search,
  },
  {
    step: "03",
    title: "Pick Date & Time",
    description:
      "Choose a published slot for an in-clinic or online visit. Not sure who to see? Ask the AI Health Assistant for guidance.",
    icon: CalendarClock,
  },
  {
    step: "04",
    title: "Pay Securely",
    description:
      "Confirm the visit by paying the ৳ consultation fee at checkout. Your invoice is available anytime in Payment History.",
    icon: CreditCard,
  },
  {
    step: "05",
    title: "Attend Consultation",
    description:
      "Join with the online meeting link or visit the clinic. Track your turn in Live Queue and receive timely notifications.",
    icon: Video,
  },
  {
    step: "06",
    title: "Follow Up & Rate",
    description:
      "Review your prescription, book a follow-up if needed, and rate your specialist after a completed consultation.",
    icon: Star,
  },
];

const quickLinks = [
  {
    label: "Find a specialist",
    description: "Browse verified doctors and book a slot",
    href: "/specialists",
    icon: Stethoscope,
  },
  {
    label: "AI Health Assistant",
    description: "Get help choosing the right department",
    href: "/dashboard/patient/ai-assistant",
    icon: Bot,
  },
  {
    label: "Emergency blood donors",
    description: "Find consented donors near you",
    href: "/blood-donors",
    icon: HeartPulse,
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
            Six clear steps from search to follow-up
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Create an account, find the right doctor, book and pay for a slot,
            attend your consultation, then manage everything afterwards in your
            dashboard. MediFlow keeps every step clear and connected.
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="relative flex flex-col items-start rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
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
              </li>
            );
          })}
        </ol>

        <div className="mt-12 rounded-2xl border border-teal-200/70 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Ready when you are
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Jump straight to what you need next.
              </p>
            </div>
            <Link
              href="/specialists"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              Find a specialist
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 transition-colors hover:border-teal-200 hover:bg-teal-50/50"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 transition-colors group-hover:bg-teal-100">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900 group-hover:text-teal-800">
                      {link.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                      {link.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
