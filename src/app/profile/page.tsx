import { Suspense } from "react";
import type { Metadata } from "next";
import {
  SessionAccess,
  SessionAccessLoading,
} from "@/components/auth/session-access";
import { ProfileForm } from "@/components/profile/ProfileForm";

export const metadata: Metadata = {
  title: "My Profile | MediFlow",
  description:
    "Update your MediFlow personal information, bio, phone number, and avatar image.",
};

export default function ProfilePage() {
  return (
    <Suspense fallback={<SessionAccessLoading />}>
      <SessionAccess>
        <div className="flex flex-col bg-white text-slate-900">
          <section className="border-b border-slate-200/70 bg-gradient-to-b from-teal-50/60 to-white py-12 sm:py-14">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                My Profile
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Manage your MediFlow profile
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Keep your personal details current. Updates are saved to your
                authenticated account and reflected across appointments and records.
              </p>
            </div>
          </section>
          <section aria-label="Profile editor" className="py-12 sm:py-14">
            <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
              <ProfileForm />
            </div>
          </section>
        </div>
      </SessionAccess>
    </Suspense>
  );
}
