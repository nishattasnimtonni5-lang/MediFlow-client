import type { Metadata } from "next";
import { AiChat } from "@/components/ai-assistant/AiChat";
import { DashboardPage, PageHeading } from "@/components/dashboard/dashboard-ui";

export const metadata: Metadata = {
  title: "AI Health Assistant | MediFlow Patient Dashboard",
  description:
    "Get general health guidance, symptom information, and specialist suggestions from the MediFlow AI Health Assistant.",
};

/**
 * AI Health Assistant page — accessible only inside the patient dashboard
 * shell, which requires an authenticated patient session (enforced by the
 * PatientDashboardLayout / RoleDashboardAccess wrapper in layout.tsx).
 */
export default function AiAssistantPage() {
  return (
    <DashboardPage className="flex h-[calc(100svh-4rem-1px)] flex-col pb-0">
      <PageHeading
        eyebrow="AI Health Assistant"
        title="Health Assistant"
        description="Ask about symptoms, conditions, or which specialist to see. This assistant provides general guidance only and does not replace professional medical advice."
      />
      {/* Chat fills the remaining height so the input stays anchored at bottom */}
      <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <AiChat />
      </div>
    </DashboardPage>
  );
}
