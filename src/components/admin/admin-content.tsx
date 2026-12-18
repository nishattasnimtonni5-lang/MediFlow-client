import {
  Activity,
  CalendarDays,
  CircleDollarSign,
  Database,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function PageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-7">
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-teal-700">
        {eyebrow}
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
        {description}
      </p>
    </div>
  );
}

function BackendNotice({ detail }: { detail: string }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950"
    >
      <Database
        className="mt-0.5 size-5 shrink-0 text-amber-700"
        aria-hidden="true"
      />
      <div>
        <p className="text-sm font-semibold">Admin data API not available</p>
        <p className="mt-1 text-sm leading-6 text-amber-900/80">{detail}</p>
      </div>
    </div>
  );
}

const overviewMetrics = [
  {
    label: "Total doctors",
    icon: Stethoscope,
    description: "Requires an administrator doctor-list or totals API.",
  },
  {
    label: "Total patients",
    icon: UsersRound,
    description: "Requires an administrator patient-list or totals API.",
  },
  {
    label: "Total appointments",
    icon: CalendarDays,
    description: "Requires an administrator appointments API.",
  },
  {
    label: "Revenue overview",
    icon: CircleDollarSign,
    description: "Requires a confirmed revenue reporting API.",
  },
];

export function AdminDashboardContent() {
  return (
    <>
      <PageHeading
        eyebrow="Overview"
        title="Good day, admin"
        description="A clear view of MediFlow operations, practitioner access, and appointment activity."
      />

      <BackendNotice detail="No admin overview, revenue, or activity-feed routes are present in this frontend workspace. Metrics and activity are intentionally not fabricated." />

      <section
        aria-label="MediFlow overview metrics"
        className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {overviewMetrics.map(({ label, icon: Icon, description }) => (
          <Card key={label} className="border-slate-200 bg-white shadow-sm">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardDescription>{label}</CardDescription>
                <CardTitle className="mt-3 text-2xl font-semibold text-slate-400">
                  —
                </CardTitle>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-xs leading-5 text-slate-500">{description}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>
              The latest changes across the MediFlow platform.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center">
              <Activity
                className="mx-auto size-6 text-slate-400"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-slate-700">
                Activity feed unavailable
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Connect an admin activity API to show real events here.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Admin access</CardTitle>
            <CardDescription>
              Your administrator role is checked on the server for this area.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-3 text-emerald-900">
              <span className="size-2 rounded-full bg-emerald-600" />
              <span className="text-sm font-medium">
                Administrator session verified
              </span>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Sensitive management actions still require authorization in their
              backend endpoints.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export function AdminResourceContent({
  title,
  description,
  apiDetail,
  requiredFeatures,
}: {
  title: string;
  description: string;
  apiDetail: string;
  requiredFeatures: string[];
}) {
  return (
    <>
      <PageHeading
        eyebrow="Management"
        title={title}
        description={description}
      />

      <BackendNotice detail={apiDetail} />

      <Card className="mt-6 border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle>Management tools are awaiting backend support</CardTitle>
          <CardDescription>
            No records or actions are simulated. These capabilities can be
            connected when the corresponding admin APIs are available.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-2">
            {requiredFeatures.map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-3 text-sm text-slate-600"
              >
                <span className="size-1.5 shrink-0 rounded-full bg-slate-400" />
                {feature}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
