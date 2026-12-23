import type { Metadata } from "next";
import { AiChat } from "@/components/ai-assistant/AiChat";
import { DashboardPage } from "@/components/dashboard/dashboard-ui";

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
    <DashboardPage className="flex h-full min-h-0 flex-col overflow-hidden py-3 pb-0 sm:py-4 sm:pb-0">
      <header className="mb-3 shrink-0">
        <h1 className="text-lg font-semibold text-slate-950 sm:text-xl">
          AI Health Assistant
        </h1>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          Ask about symptoms, conditions, or specialists. General guidance only,
          not medical advice.
        </p>
      </header>
      <div className="mt-1 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <AiChat />
      </div>
    </DashboardPage>
  );
}
