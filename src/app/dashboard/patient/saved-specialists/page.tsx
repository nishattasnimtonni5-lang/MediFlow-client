import type { Metadata } from "next";
import { SavedSpecialistsView } from "@/components/wishlist/saved-specialists-view";

export const metadata: Metadata = {
  title: "Saved Specialists | MediFlow Patient Dashboard",
  description:
    "Review your bookmarked specialists and quickly book follow-up consultations.",
};

export default function PatientSavedSpecialistsPage() {
  return <SavedSpecialistsView />;
}
