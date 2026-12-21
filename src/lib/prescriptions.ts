export interface PrescriptionMedicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface PrescriptionDoctorDetails {
  _id: string;
  doctorId: string;
  name: string;
  specialization: string;
  qualification: string;
  hospital: string;
  profileImage: string;
  email: string;
}

export interface PrescriptionPatientDetails {
  _id: string;
  name: string;
  email: string;
}

export interface PrescriptionAppointmentDetails {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: string;
  status: string;
}

export interface RawPrescription {
  _id: string;
  appointment: string;
  doctor: string;
  doctorId: string;
  patient: string;
  diagnosis?: string;
  medicines?: PrescriptionMedicine[];
  advice?: string;
  followUpDate?: string | null;
  medicineName?: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
  instructions?: string;
  createdAt?: string;
  updatedAt?: string;
  doctorDetails?: PrescriptionDoctorDetails | null;
  patientDetails?: PrescriptionPatientDetails | null;
  appointmentDetails?: PrescriptionAppointmentDetails | null;
}

export interface Prescription {
  _id: string;
  appointment: string;
  doctor: string;
  doctorId: string;
  patient: string;
  diagnosis: string;
  medicines: PrescriptionMedicine[];
  advice: string;
  followUpDate: string | null;
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  createdAt?: string;
  updatedAt?: string;
  doctorDetails: PrescriptionDoctorDetails | null;
  patientDetails: PrescriptionPatientDetails | null;
  appointmentDetails: PrescriptionAppointmentDetails | null;
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const normalizeMedicine = (
  medicine: PrescriptionMedicine,
): PrescriptionMedicine => ({
  name: typeof medicine?.name === "string" ? medicine.name.trim() : "",
  dosage: typeof medicine?.dosage === "string" ? medicine.dosage.trim() : "",
  frequency:
    typeof medicine?.frequency === "string" ? medicine.frequency.trim() : "",
  duration:
    typeof medicine?.duration === "string" ? medicine.duration.trim() : "",
  instructions:
    typeof medicine?.instructions === "string"
      ? medicine.instructions.trim()
      : "",
});

export function normalizePrescription(raw: RawPrescription): Prescription {
  const medicines = Array.isArray(raw.medicines)
    ? raw.medicines
        .map(normalizeMedicine)
        .filter((medicine) => medicine.name.length > 0)
    : [];

  const legacyMedicine: PrescriptionMedicine | null =
    typeof raw.medicineName === "string" && raw.medicineName.trim()
      ? {
          name: raw.medicineName.trim(),
          dosage: (raw.dosage ?? "").trim(),
          frequency: (raw.frequency ?? "").trim(),
          duration: (raw.duration ?? "").trim(),
          instructions: (raw.instructions ?? "").trim(),
        }
      : null;

  const resolvedMedicines =
    medicines.length > 0
      ? medicines
      : legacyMedicine
        ? [legacyMedicine]
        : [];
  const primary = resolvedMedicines[0];

  return {
    _id: raw._id,
    appointment: raw.appointment,
    doctor: raw.doctor,
    doctorId: raw.doctorId,
    patient: raw.patient,
    diagnosis: (raw.diagnosis ?? "").trim(),
    medicines: resolvedMedicines,
    advice: (raw.advice ?? "").trim(),
    followUpDate: raw.followUpDate?.trim() || null,
    medicineName: primary?.name ?? "",
    dosage: primary?.dosage ?? "",
    frequency: primary?.frequency ?? "",
    duration: primary?.duration ?? "",
    instructions: primary?.instructions ?? "",
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    doctorDetails: raw.doctorDetails ?? null,
    patientDetails: raw.patientDetails ?? null,
    appointmentDetails: raw.appointmentDetails ?? null,
  };
}

function parseDateOnly(value: string): Date | null {
  if (!DATE_ONLY_PATTERN.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function formatDateValue(value?: string | null): string {
  if (!value) {
    return "Unavailable";
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return "Unavailable";
  }

  const dateOnly = parseDateOnly(trimmed);
  if (dateOnly) {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(dateOnly);
  }

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return trimmed;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeValue(value?: string | null): string {
  if (!value) {
    return "Unavailable";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatTimeValue(value?: string | null): string {
  const match = TIME_PATTERN.exec(value?.trim() ?? "");
  if (!match) {
    return value?.trim() ?? "";
  }

  const hour = Number(match[1]);
  const minute = match[2];
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute} ${period}`;
}

export function formatAppointmentDate(
  details?: PrescriptionAppointmentDetails | null,
): string {
  if (!details) {
    return "Appointment details unavailable";
  }

  const date = formatDateValue(details.date);
  const start = formatTimeValue(details.startTime);
  const end = formatTimeValue(details.endTime);
  const timeRange = start && end ? `${start} - ${end}` : start || end;

  return timeRange ? `${date} · ${timeRange}` : date;
}

export function formatConsultationMode(mode?: string | null): string {
  if (mode === "Online") {
    return "Online consultation";
  }
  if (mode === "In-Person") {
    return "In-person consultation";
  }
  return mode?.trim() || "Consultation mode unavailable";
}

export function getInitials(name?: string | null): string {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return parts[0]?.slice(0, 2).toUpperCase() ?? "PT";
}

export class PrescriptionPdfError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PrescriptionPdfError";
    this.status = status;
  }
}

export async function openPrescriptionPdf(
  pdfUrl: string,
  mode: "view" | "download",
  filename: string,
): Promise<void> {
  let popup: Window | null = null;

  if (mode === "view") {
    popup = window.open("", "_blank");
    if (popup) {
      try {
        popup.document.title = "Loading prescription PDF...";
        if (popup.document.body) {
          popup.document.body.innerHTML =
            '<p style="font-family: system-ui, sans-serif; padding: 24px; color: #475569;">Preparing prescription PDF...</p>';
        }
      } catch {
        // Ignore inability to style the temporary popup document.
      }
    }
  }

  try {
    const response = await fetch(pdfUrl, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/pdf",
      },
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { message?: unknown }
        | null;
      const message =
        typeof payload?.message === "string" && payload.message.trim()
          ? payload.message.trim()
          : "Unable to generate prescription PDF.";
      throw new PrescriptionPdfError(message, response.status);
    }

    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      throw new PrescriptionPdfError(
        "The server returned an empty PDF file.",
        500,
      );
    }

    const objectUrl = URL.createObjectURL(blob);

    if (mode === "view") {
      if (popup && !popup.closed) {
        popup.location.replace(objectUrl);
      } else {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      }
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } else {
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
    }
  } catch (error) {
    if (popup && !popup.closed) {
      popup.close();
    }

    if (error instanceof PrescriptionPdfError) {
      throw error;
    }

    throw new PrescriptionPdfError(
      "Unable to reach the care server. Check your connection and try again.",
      0,
    );
  }
}
