"use server";

import { getMediFlowDb } from "@/lib/mongodb";

export type ContactFormState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; reference: string };

interface TicketDocument {
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "Open";
  source: "contact-form";
  createdAt: Date;
}

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Persists a support ticket in the MediFlow MongoDB database. The action runs
 * on the server, so validation and the database write never depend on client
 * trust. Returns a reference the patient can quote when following up.
 */
export async function submitSupportTicket(
  _prevState: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const name = text(formData, "name");
  const email = text(formData, "email").toLowerCase();
  const subject = text(formData, "subject");
  const message = text(formData, "message");

  if (name.length < 2 || name.length > 80) {
    return { status: "error", message: "Enter your full name (2 to 80 characters)." };
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { status: "error", message: "Enter a valid email address so support can reply." };
  }
  if (subject.length < 3 || subject.length > 120) {
    return { status: "error", message: "Enter a subject between 3 and 120 characters." };
  }
  if (message.length < 10 || message.length > 2000) {
    return { status: "error", message: "Describe your request in 10 to 2000 characters." };
  }

  try {
    const db = await getMediFlowDb();
    const ticket: TicketDocument = {
      name,
      email,
      subject,
      message,
      status: "Open",
      source: "contact-form",
      createdAt: new Date(),
    };
    const result = await db
      .collection<TicketDocument>("supportTickets")
      .insertOne(ticket);
    return {
      status: "success",
      reference: result.insertedId.toString(),
    };
  } catch (error) {
    console.error("Failed to submit support ticket:", error);
    return {
      status: "error",
      message:
        "We could not submit your ticket right now. Please retry or call the support hotline below.",
    };
  }
}
