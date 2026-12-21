"use client";

import { useState, type ReactNode } from "react";
import {
  CalendarDays,
  Clock,
  Download,
  Eye,
  FileText,
  Loader2,
  Pill,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/dashboard-ui";
import {
  formatAppointmentDate,
  formatConsultationMode,
  formatDateValue,
  formatDateTimeValue,
  getInitials,
  openPrescriptionPdf,
  PrescriptionPdfError,
  type Prescription,
} from "@/lib/prescriptions";
import { cn } from "@/lib/utils";

function InfoTile({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-teal-600"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-slate-800">
          {value}
        </dd>
      </div>
    </div>
  );
}

export function PrescriptionCard({
  prescription,
  pdfBaseUrl,
}: {
  prescription: Prescription;
  pdfBaseUrl: string;
}) {
  const [pdfAction, setPdfAction] = useState<"view" | "download" | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const doctor = prescription.doctorDetails;
  const patient = prescription.patientDetails;
  const appointment = prescription.appointmentDetails;
  const patientName = patient?.name?.trim() || "Patient record unavailable";
  const doctorName = doctor?.name?.trim() || "Doctor record unavailable";
  const doctorSubtitle = [doctor?.specialization, doctor?.hospital]
    .map((item) => item?.trim())
    .filter(Boolean)
    .join(" · ");
  const mode = appointment?.mode;
  const isOnline = mode === "Online";
  const medicineCount = prescription.medicines.length;

  async function handlePdf(modeToOpen: "view" | "download") {
    if (pdfAction) {
      return;
    }

    setPdfError(null);
    setPdfAction(modeToOpen);

    try {
      const query = modeToOpen === "download" ? "?download=1" : "";
      await openPrescriptionPdf(
        `${pdfBaseUrl}/${prescription._id}/pdf${query}`,
        modeToOpen,
        `MediFlow-Prescription-${prescription._id}.pdf`,
      );
    } catch (error) {
      setPdfError(
        error instanceof PrescriptionPdfError
          ? error.message
          : "Unable to open the prescription PDF. Please try again.",
      );
    } finally {
      setPdfAction(null);
    }
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Pill className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                Prescription
              </h3>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                {medicineCount === 1
                  ? "1 medicine"
                  : `${medicineCount} medicines`}
              </span>
              {mode && (
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-medium",
                    isOnline
                      ? "bg-sky-50 text-sky-700"
                      : "bg-amber-50 text-amber-700",
                  )}
                >
                  {mode}
                </span>
              )}
              {appointment?.status && (
                <StatusBadge status={appointment.status} />
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {prescription.createdAt
                ? `Prescribed ${formatDateTimeValue(prescription.createdAt)}`
                : "Prescribed date unavailable"}
            </p>
          </div>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-sm font-semibold text-slate-600">
          {getInitials(patientName)}
        </span>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <InfoTile
          icon={UserRound}
          label="Patient"
          value={
            <span>
              {patientName}
              {patient?._id ? (
                <span className="block font-mono text-[11px] font-normal text-slate-500">
                  {patient._id}
                </span>
              ) : null}
            </span>
          }
        />
        <InfoTile
          icon={Stethoscope}
          label="Prescribing doctor"
          value={
            <span>
              {doctorName}
              {doctorSubtitle ? (
                <span className="block text-xs font-normal text-slate-500">
                  {doctorSubtitle}
                </span>
              ) : null}
              <span className="block text-xs font-normal text-slate-500">
                Doctor ID: {doctor?.doctorId || prescription.doctorId || "N/A"}
              </span>
            </span>
          }
        />
        <InfoTile
          icon={CalendarDays}
          label="Appointment"
          value={formatAppointmentDate(appointment)}
        />
        <InfoTile
          icon={Clock}
          label="Consultation mode"
          value={formatConsultationMode(mode)}
        />
        <InfoTile
          icon={CalendarDays}
          label="Follow-up date"
          value={
            prescription.followUpDate
              ? formatDateValue(prescription.followUpDate)
              : "Not scheduled"
          }
        />
        <InfoTile
          icon={FileText}
          label="Appointment reference"
          value={
            <span className="break-all font-mono text-xs text-slate-700">
              {prescription.appointment}
            </span>
          }
        />
      </dl>

      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Diagnosis
        </p>
        <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-slate-700">
          {prescription.diagnosis || "No diagnosis recorded."}
        </p>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Medicines
          </p>
          <span className="text-xs text-slate-400">
            {medicineCount} {medicineCount === 1 ? "item" : "items"}
          </span>
        </div>
        {medicineCount === 0 ? (
          <p className="mt-2 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-3 text-sm text-slate-500">
            No medicine details are available for this prescription.
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">Medicine</th>
                  <th className="px-3 py-2 font-semibold">Dosage</th>
                  <th className="px-3 py-2 font-semibold">Frequency</th>
                  <th className="px-3 py-2 font-semibold">Duration</th>
                  <th className="px-3 py-2 font-semibold">Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prescription.medicines.map((medicine, index) => (
                  <tr
                    key={`${prescription._id}-medicine-${index}`}
                    className="align-top"
                  >
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">
                      {medicine.name}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">
                      {medicine.dosage}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">
                      {medicine.frequency}
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">
                      {medicine.duration}
                    </td>
                    <td className="whitespace-pre-line px-3 py-2.5 text-slate-700">
                      {medicine.instructions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Advice
        </p>
        <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-slate-700">
          {prescription.advice || "No additional advice recorded."}
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="break-all text-xs text-slate-500">
            Prescription ID:{" "}
            <span className="font-mono text-slate-600">
              {prescription._id}
            </span>
          </p>
          {pdfError && (
            <p
              role="alert"
              className="mt-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700"
            >
              {pdfError}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void handlePdf("view");
            }}
            disabled={pdfAction !== null}
          >
            {pdfAction === "view" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Eye className="size-3.5" aria-hidden="true" />
            )}
            View PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void handlePdf("download");
            }}
            disabled={pdfAction !== null}
          >
            {pdfAction === "download" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="size-3.5" aria-hidden="true" />
            )}
            Download PDF
          </Button>
        </div>
      </div>
    </article>
  );
}
