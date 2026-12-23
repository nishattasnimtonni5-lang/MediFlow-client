import type { Metadata } from "next";
import { AiChat } from "@/components/ai-assistant/AiChat";
import { DashboardPage } from "@/components/dashboard/dashboard-ui";

export const metadata: Metadata = {
  title: "AI Health Assistant | MediFlow Doctor Dashboard",
  description:
    "Use the MediFlow AI Health Assistant for general health information and patient education.",
};

export default function DoctorAiAssistantPage() {
  return (
    <DashboardPage className="flex h-full min-h-0 flex-col overflow-hidden py-3 pb-0 sm:py-4 sm:pb-0">
      <header className="mb-3 shrink-0">
        <h1 className="text-lg font-semibold text-slate-950 sm:text-xl">
          AI Health Assistant
        </h1>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          General health information for patient education only. This does not
          replace clinical judgment.
        </p>
      </header>
      <div className="mt-1 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <AiChat endpoint="/api/v1/ai/doctor/chat" />
      </div>
    </DashboardPage>
  );
}
