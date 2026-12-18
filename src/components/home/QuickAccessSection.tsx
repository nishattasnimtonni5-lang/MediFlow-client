import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  FileText,
  Stethoscope,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const quickActions = [
  {
    title: "Find Specialists",
    description:
      "Search experienced physicians across cardiology, pediatrics, neurology, and more.",
    href: "/specialists",
    cta: "Browse Specialists",
    icon: Stethoscope,
    iconBg: "bg-teal-50 text-teal-600",
  },
  {
    title: "Book an Appointment",
    description:
      "Choose an available time slot and schedule an in-clinic or virtual consultation.",
    href: "/appointments/book",
    cta: "Schedule Visit",
    icon: CalendarPlus,
    iconBg: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "My Appointments",
    description:
      "Review upcoming visits, check clinic details, or reschedule when your plans change.",
    href: "/appointments",
    cta: "View Appointments",
    icon: CalendarCheck,
    iconBg: "bg-teal-50 text-teal-600",
  },
  {
    title: "Medical Records",
    description:
      "Access visit summaries, prescriptions, and lab documents securely in one place.",
    href: "/medical-records",
    cta: "Open Records",
    icon: FileText,
    iconBg: "bg-emerald-50 text-emerald-600",
  },
];

export default function QuickAccessSection() {
  return (
    <section
      aria-labelledby="quick-access-heading"
      className="border-y border-slate-200/70 bg-slate-50/80 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            Quick Access
          </p>
          <h2
            id="quick-access-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Everything you need for your care
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Jump straight to the patient tools you use most—from finding the
            right doctor to checking your health records.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white py-5 shadow-xs ring-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
              >
                <div>
                  <CardHeader className="px-5">
                    <div
                      className={`mb-3 flex size-11 items-center justify-center rounded-xl ${item.iconBg}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-base font-semibold text-slate-900">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-5 pt-2">
                    <CardDescription className="text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </CardDescription>
                  </CardContent>
                </div>

                <CardFooter className="mt-5 border-t-0 bg-transparent px-5 pt-0 pb-0">
                  <Link
                    href={item.href}
                    className="group inline-flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"
                  >
                    <span>{item.cta}</span>
                    <ArrowRight
                      className="size-4 text-teal-600 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
