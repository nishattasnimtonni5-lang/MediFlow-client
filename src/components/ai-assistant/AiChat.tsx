"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  CalendarPlus,
  CircleAlert,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Stethoscope,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// API types — mirror the backend response shape exactly
// ---------------------------------------------------------------------------

interface SuggestedDoctor {
  _id?: string;
  doctorId?: string;
  name: string;
  specialization?: string;
  qualification?: string;
  hospital?: string;
  consultationFee?: number;
  profileImage?: string | null;
  rating?: number;
}

interface AiChatResponse {
  assistantMessage: string;
  recommendedDepartment?: string | null;
  suggestedDoctors?: SuggestedDoctor[];
  safetyDisclaimer?: string | null;
  requiresUrgentAttention?: boolean;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

// ---------------------------------------------------------------------------
// Local chat message shape (session-only, never persisted)
// ---------------------------------------------------------------------------

type MessageRole = "user" | "assistant";

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  response?: AiChatResponse; // only set on assistant messages
  isError?: boolean;
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function sendChatMessage(
  messages: Array<{ role: MessageRole; content: string }>,
): Promise<AiChatResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/ai/chat`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ messages }),
    });
  } catch {
    throw new ApiError(
      "Cannot reach the AI assistant. Check your connection and try again.",
      0,
    );
  }

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<AiChatResponse> | null;

  if (!response.ok || !payload?.success) {
    const message =
      typeof payload?.message === "string" && payload.message.trim()
        ? payload.message.trim()
        : "The AI assistant returned an unexpected response. Please try again.";
    throw new ApiError(message, response.status);
  }

  if (!payload.data) {
    throw new ApiError("The server returned an empty response.", 500);
  }

  return payload.data;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function WelcomeState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
        <Bot className="size-8" aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          AI Health Assistant
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">
          Describe your symptoms or ask a general health question. I can suggest
          which department or specialist may be relevant and help you prepare
          questions for your consultation.
        </p>
      </div>
      <div
        role="note"
        className="mt-2 flex max-w-sm items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-3 text-left text-xs leading-relaxed text-amber-900"
      >
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
        <span>
          <strong>Not a substitute for medical care.</strong> This assistant
          provides general guidance only. Always consult a qualified clinician for
          personal health concerns.
        </span>
      </div>
    </div>
  );
}

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="flex max-w-[80%] items-end gap-2">
        <div className="rounded-2xl rounded-br-sm bg-teal-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-xs">
          {content}
        </div>
        <span className="mb-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
          <User className="size-4" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

function ErrorBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-start">
      <div className="flex max-w-[85%] items-end gap-2">
        <span className="mb-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
          <CircleAlert className="size-4" aria-hidden="true" />
        </span>
        <div className="rounded-2xl rounded-bl-sm border border-red-200 bg-red-50 px-4 py-2.5 text-sm leading-relaxed text-red-800">
          {content}
        </div>
      </div>
    </div>
  );
}

function AssistantBubble({ message }: { message: ChatMessage }) {
  const r = message.response;
  const isUrgent = r?.requiresUrgentAttention === true;

  return (
    <div className="flex justify-start">
      <div className="flex max-w-[85%] items-end gap-2">
        <span
          className={cn(
            "mb-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
            isUrgent ? "bg-red-100 text-red-600" : "bg-teal-100 text-teal-700",
          )}
        >
          {isUrgent ? (
            <AlertTriangle className="size-4" aria-hidden="true" />
          ) : (
            <Bot className="size-4" aria-hidden="true" />
          )}
        </span>

        <div className="space-y-3">
          {/* Urgent attention banner */}
          {isUrgent && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-3 text-xs font-semibold leading-relaxed text-red-800"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden="true" />
              This message indicates a potentially urgent health concern.
              Please contact a healthcare professional or emergency services
              immediately if needed.
            </div>
          )}

          {/* Main reply bubble */}
          <div
            className={cn(
              "rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm leading-relaxed shadow-xs",
              isUrgent
                ? "border border-red-200 bg-red-50 text-red-900"
                : "border border-slate-200/80 bg-white text-slate-800",
            )}
          >
            {message.content}
          </div>

          {/* Recommended department */}
          {r?.recommendedDepartment && (
            <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs font-medium text-teal-800">
              <Stethoscope className="size-3.5 shrink-0 text-teal-600" aria-hidden="true" />
              Suggested department:{" "}
              <strong>{r.recommendedDepartment}</strong>
            </div>
          )}

          {/* Suggested doctors — rendered only from real backend data */}
          {r?.suggestedDoctors && r.suggestedDoctors.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Specialists you may want to see
              </p>
              {r.suggestedDoctors.map((doctor, index) => {
                const bookingId = doctor.doctorId ?? doctor._id ?? "";
                return (
                  <div
                    key={doctor._id ?? doctor.doctorId ?? index}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 text-sm shadow-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">{doctor.name}</p>
                      {doctor.specialization && (
                        <p className="text-xs text-teal-700">{doctor.specialization}</p>
                      )}
                      {doctor.hospital && (
                        <p className="mt-0.5 text-xs text-slate-500">{doctor.hospital}</p>
                      )}
                      {typeof doctor.consultationFee === "number" && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          Fee: ${doctor.consultationFee.toLocaleString("en-US")}
                        </p>
                      )}
                    </div>
                    {bookingId && (
                      <Link
                        href={`/appointments/book?doctorId=${encodeURIComponent(bookingId)}`}
                        className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100"
                      >
                        <CalendarPlus className="size-3" aria-hidden="true" />
                        Book
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Safety disclaimer */}
          {r?.safetyDisclaimer && (
            <div
              role="note"
              className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-3 text-xs leading-relaxed text-amber-900"
            >
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-amber-600" aria-hidden="true" />
              {r.safetyDisclaimer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-end gap-2">
        <span className="mb-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
          <Bot className="size-4" aria-hidden="true" />
        </span>
        <div
          aria-label="AI assistant is typing"
          className="flex h-9 items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200/80 bg-white px-4 shadow-xs"
        >
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              style={{ animationDelay: `${delay}ms` }}
              className="size-2 animate-bounce rounded-full bg-slate-400"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function AiChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const requestIdRef = useRef(0);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = useCallback(
    async (userText: string) => {
      const trimmed = userText.trim();
      if (!trimmed || isLoading) return;

      setSendError(null);
      setInput("");

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      const requestId = ++requestIdRef.current;

      // Build conversation history to send (user + previous assistant messages)
      const history = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      try {
        const data = await sendChatMessage(history);

        if (requestId !== requestIdRef.current) return;

        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.assistantMessage,
          response: data,
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;

        const errorText =
          err instanceof Error && err.message.trim()
            ? err.message
            : "Something went wrong. Please try again.";

        setSendError(errorText);

        // Render the error inline as a message bubble too so it stays visible
        // even after the user types next
        const errorMsg: ChatMessage = {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: errorText,
          isError: true,
        };
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setTimeout(() => inputRef.current?.focus(), 50);
        }
      }
    },
    [isLoading, messages],
  );

  const onFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void handleSubmit(input);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit(input);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="flex h-full flex-col">
      {/* Message area */}
      <div
        role="log"
        aria-label="Chat conversation"
        aria-live="polite"
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {!hasMessages ? (
          <WelcomeState />
        ) : (
          <div className="space-y-5 px-4 py-6 sm:px-6">
            {messages.map((msg) => {
              if (msg.role === "user") {
                return <UserBubble key={msg.id} content={msg.content} />;
              }
              if (msg.isError) {
                return <ErrorBubble key={msg.id} content={msg.content} />;
              }
              return <AssistantBubble key={msg.id} message={msg} />;
            })}
            {isLoading && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Fixed input area */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
        {sendError && (
          <p
            role="alert"
            className="mb-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />
            {sendError}
            <button
              type="button"
              onClick={() => setSendError(null)}
              className="ml-auto rounded p-0.5 hover:bg-red-100"
              aria-label="Dismiss error"
            >
              <RefreshCw className="size-3" aria-hidden="true" />
            </button>
          </p>
        )}

        <form onSubmit={onFormSubmit} className="flex items-end gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="ai-chat-input" className="sr-only">
              Type your health question
            </label>
            <textarea
              ref={inputRef}
              id="ai-chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Describe your symptoms or ask a general health question…"
              rows={1}
              disabled={isLoading}
              className={cn(
                "w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors",
                "placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100",
                "disabled:pointer-events-none disabled:opacity-60",
                "max-h-40 overflow-y-auto",
              )}
              style={{ minHeight: "2.75rem" }}
              onInput={(e) => {
                const el = e.currentTarget;
                el.style.height = "auto";
                el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
              }}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
            className={cn(
              "inline-flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
              "bg-teal-600 text-white shadow-xs hover:bg-teal-700",
              "disabled:pointer-events-none disabled:opacity-50",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600",
            )}
          >
            {isLoading ? (
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="size-5" aria-hidden="true" />
            )}
          </button>
        </form>

        <p className="mt-2 text-center text-xs text-slate-400">
          Press <kbd className="rounded border border-slate-300 px-1 font-mono text-[11px]">Enter</kbd> to send ·{" "}
          <kbd className="rounded border border-slate-300 px-1 font-mono text-[11px]">Shift+Enter</kbd> for new line ·
          General guidance only — not medical advice
        </p>
      </div>
    </div>
  );
}
