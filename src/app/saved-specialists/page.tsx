import { Suspense } from "react";
import type { Metadata } from "next";
import {
  SessionAccess,
  SessionAccessLoading,
} from "@/components/auth/session-access";
import { SavedSpecialistsView } from "@/components/wishlist/saved-specialists-view";

export const metadata: Metadata = {
  title: "Saved Specialists | MediFlow",
  description:
    "Quickly book your preferred MediFlow specialists saved to your private wishlist.",
};

export default function SavedSpecialistsPage() {
  return (
    <Suspense fallback={<SessionAccessLoading />}>
      <SessionAccess role="patient">
        <div className="min-h-[70vh] bg-slate-50 text-slate-900">
          <SavedSpecialistsView />
        </div>
      </SessionAccess>
    </Suspense>
  );
}
