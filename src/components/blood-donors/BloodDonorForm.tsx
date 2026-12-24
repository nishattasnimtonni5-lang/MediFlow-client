"use client";

import { useId, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import {
  BLOOD_DONOR_AVAILABILITY_STATUSES,
  BLOOD_GROUPS,
  type BloodDonorAvailabilityStatus,
  type BloodDonorProfile,
  type BloodGroup,
} from "@/lib/blood-donors";
import { cn } from "@/lib/utils";

export interface BloodDonorFormValues {
  bloodGroup: BloodGroup;
  district: string;
  cityArea: string;
  contactNumber: string;
  availabilityStatus: BloodDonorAvailabilityStatus;
  consentGiven: boolean;
}

export function BloodDonorForm({
  mode,
  initialProfile,
  isSubmitting,
  serverError,
  onSubmit,
  onCancel,
}: {
  mode: "register" | "edit";
  initialProfile?: BloodDonorProfile | null;
  isSubmitting: boolean;
  serverError: string | null;
  onSubmit: (values: BloodDonorFormValues) => void | Promise<void>;
  onCancel?: () => void;
}) {
  const idPrefix = useId();
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(
    initialProfile?.bloodGroup ?? "O+",
  );
  const [district, setDistrict] = useState(initialProfile?.district ?? "");
  const [cityArea, setCityArea] = useState(initialProfile?.cityArea ?? "");
  const [contactNumber, setContactNumber] = useState(
    initialProfile?.contactNumber ?? "",
  );
  const [availabilityStatus, setAvailabilityStatus] =
    useState<BloodDonorAvailabilityStatus>(
      initialProfile && initialProfile.isActive
        ? initialProfile.availabilityStatus
        : "Available",
    );
  const [consentGiven, setConsentGiven] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const cleanDistrict = district.trim();
    const cleanCityArea = cityArea.trim();
    const cleanContact = contactNumber.trim();

    if (!cleanDistrict || cleanDistrict.length > 80) {
      setFormError("District is required and must be at most 80 characters.");
      return;
    }
    if (!cleanCityArea || cleanCityArea.length > 80) {
      setFormError("City / area is required and must be at most 80 characters.");
      return;
    }
    if (!/^[+\d\s().-]+$/.test(cleanContact)) {
      setFormError("Enter a valid contact number using digits and + - ( ) only.");
      return;
    }
    const digitCount = cleanContact.replace(/\D/g, "").length;
    if (digitCount < 7 || digitCount > 15) {
      setFormError("Contact number must contain 7 to 15 digits.");
      return;
    }
    if (mode === "register" && !consentGiven) {
      setFormError(
        "Please give explicit consent before registering as a blood donor.",
      );
      return;
    }

    await onSubmit({
      bloodGroup,
      district: cleanDistrict,
      cityArea: cleanCityArea,
      contactNumber: cleanContact,
      availabilityStatus,
      consentGiven: mode === "register" ? consentGiven : true,
    });
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {mode === "edit"
              ? "Edit blood donor profile"
              : initialProfile
                ? "Reactivate blood donor profile"
                : "Register as a blood donor"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Only your blood group, district, city/area, availability, and
            contact number are shown to signed-in users searching for donors.
          </p>
        </div>
        {mode === "edit" && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:opacity-60"
          >
            Cancel
          </button>
        )}
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-blood-group`}
          className="text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          Blood group
        </label>
        <select
          id={`${idPrefix}-blood-group`}
          value={bloodGroup}
          onChange={(event) => setBloodGroup(event.target.value as BloodGroup)}
          disabled={isSubmitting}
          className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-semibold text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {BLOOD_GROUPS.map((group) => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <div>
          <label
            htmlFor={`${idPrefix}-district`}
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            District
          </label>
          <input
            id={`${idPrefix}-district`}
            type="text"
            value={district}
            onChange={(event) => setDistrict(event.target.value)}
            maxLength={80}
            required
            disabled={isSubmitting}
            placeholder="e.g. Dhaka"
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-city-area`}
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            City / Area
          </label>
          <input
            id={`${idPrefix}-city-area`}
            type="text"
            value={cityArea}
            onChange={(event) => setCityArea(event.target.value)}
            maxLength={80}
            required
            disabled={isSubmitting}
            placeholder="e.g. Dhanmondi"
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-contact`}
          className="text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          Contact number
        </label>
        <input
          id={`${idPrefix}-contact`}
          type="tel"
          value={contactNumber}
          onChange={(event) => setContactNumber(event.target.value)}
          maxLength={30}
          required
          disabled={isSubmitting}
          placeholder="e.g. +880 1712 345678"
          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      <fieldset disabled={isSubmitting}>
        <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Availability
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {BLOOD_DONOR_AVAILABILITY_STATUSES.map((status) => {
            const selected = availabilityStatus === status;
            return (
              <label
                key={status}
                className={cn(
                  "flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors",
                  selected
                    ? status === "Available"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                      : "border-slate-300 bg-slate-100 text-slate-700 ring-1 ring-slate-200"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50",
                  isSubmitting && "cursor-not-allowed opacity-60",
                )}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-availability`}
                  value={status}
                  checked={selected}
                  onChange={() => setAvailabilityStatus(status)}
                  className="sr-only"
                />
                {selected && (
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                )}
                {status}
              </label>
            );
          })}
        </div>
      </fieldset>

      {mode === "register" ? (
        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-teal-100 bg-teal-50/60 p-3 text-xs leading-relaxed text-slate-700">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(event) => setConsentGiven(event.target.checked)}
            disabled={isSubmitting}
            required
            className="mt-0.5 size-4 shrink-0 accent-teal-600"
          />
          <span>
            <span className="font-semibold text-slate-900">
              I give explicit consent
            </span>{" "}
            to be listed as an emergency blood donor and to let signed-in
            MediFlow users see my contact number. I understand I can update my
            availability or opt out at any time.
          </span>
        </label>
      ) : (
        <p className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-teal-600"
            aria-hidden="true"
          />
          Your saved consent remains on file. Only trusted profile fields can be
          changed here, and you can opt out at any time.
        </p>
      )}

      {(formError || serverError) && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium leading-relaxed text-red-700"
        >
          {formError ?? serverError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting && (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          )}
          {isSubmitting
            ? mode === "edit"
              ? "Saving..."
              : "Registering..."
            : mode === "edit"
              ? "Save changes"
              : initialProfile
                ? "Reactivate profile"
                : "Register as donor"}
        </button>
        {mode === "register" && initialProfile && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
