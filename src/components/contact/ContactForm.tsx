"use client";

import { useActionState } from "react";
import { CheckCircle2, CircleAlert, Send } from "lucide-react";
import {
  submitSupportTicket,
  type ContactFormState,
} from "@/app/contact/actions";

const INITIAL_STATE: ContactFormState = { status: "idle" };

export function ContactForm() {
  const [state, formAction, isPending] = useActionState(
    submitSupportTicket,
    INITIAL_STATE,
  );

  if (state.status === "success") {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-sm text-emerald-900"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Support ticket submitted</p>
            <p className="mt-1 leading-6 text-emerald-900/85">
              Our support team will reply to your email address. Keep this
              reference for follow-up:{" "}
              <span className="font-mono font-semibold">{state.reference}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            placeholder="Your full name"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          />
        </div>
      </div>
      <div>
        <label
          htmlFor="contact-subject"
          className="text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          required
          placeholder="What is this about?"
          className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
        />
      </div>
      <div>
        <label
          htmlFor="contact-message"
          className="text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          placeholder="Tell us how the MediFlow team can help."
          className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
        />
      </div>

      {state.status === "error" && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:pointer-events-none disabled:opacity-60"
      >
        <Send className="size-4" aria-hidden="true" />
        {isPending ? "Submitting ticket..." : "Submit support ticket"}
      </button>
      <p className="text-xs leading-5 text-slate-500">
        Submitting creates a tracked support ticket in MediFlow and emails you a
        reply from the support desk.
      </p>
    </form>
  );
}
