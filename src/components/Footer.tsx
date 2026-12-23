"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, ShieldAlert } from "lucide-react";
import MediFlowLogo from "@/components/MediFlowLogo";

const emptySubscribe = () => () => {};

const quickLinks = [
  { name: "Home", href: "/" },
  { name: "Find Specialists", href: "/specialists" },
  { name: "Clinics & Departments", href: "/departments" },
  { name: "How It Works", href: "/#how-it-works" },
  { name: "About Us", href: "/about" },
  { name: "Contact & Support", href: "/contact" },
];

const patientLinks = [
  { name: "Book an Appointment", href: "/appointments/book" },
  { name: "My Appointments", href: "/appointments" },
  { name: "Medical Records", href: "/medical-records" },
  { name: "My Profile", href: "/profile" },
];

function XSocialIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-4"
      aria-hidden="true"
    >
      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4z" />
    </svg>
  );
}

export default function Footer() {
  const pathname = usePathname();
  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => null
  );

  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return null;
  }

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-9 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <MediFlowLogo />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              MediFlow helps patients connect with trusted specialists, schedule
              appointments seamlessly, and stay organized across every step of
              their care journey.
            </p>
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              <ShieldAlert
                className="mt-0.5 size-4 shrink-0 text-teal-600"
                aria-hidden="true"
              />
              <p>
                <span className="font-semibold text-slate-800">
                  Health Disclaimer:
                </span>{" "}
                Information provided on MediFlow, including the AI Health
                Assistant, is for general informational purposes only and does
                not constitute medical advice, diagnosis, or treatment. Always
                consult a qualified healthcare professional—or call emergency
                services in an urgent medical situation.
              </p>
            </div>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Quick Navigation
            </h3>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-slate-600 transition-colors hover:text-teal-700"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Patient Services
            </h3>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {patientLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-slate-600 transition-colors hover:text-teal-700"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            © {year ?? ""} MediFlow. All rights reserved.
          </p>

          <div className="flex items-center gap-2.5">
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="MediFlow on X (formerly Twitter)"
              className="flex size-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
            >
              <XSocialIcon />
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="MediFlow on LinkedIn"
              className="flex size-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
            >
              <LinkedInIcon />
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="MediFlow on Facebook"
              className="flex size-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
            >
              <FacebookIcon />
            </a>
            <a
              href="mailto:support@mediflow.health"
              aria-label="Email MediFlow Support"
              className="flex size-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
            >
              <Mail className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
