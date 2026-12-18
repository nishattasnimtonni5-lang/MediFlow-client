import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import { getMediFlowDb } from "@/lib/mongodb";

interface SlotDocument {
  _id: ObjectId;
  doctorId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  mode?: string;
  consultationFee?: number;
  isBooked?: boolean;
}

interface DoctorDocument {
  _id: unknown;
  doctorId?: string;
  consultationFee?: number;
  isVerified?: boolean;
  isSuspended?: boolean;
}

interface AppointmentDocument {
  patient: string;
  doctor: unknown;
  doctorId: string;
  slot: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: string;
  status: "Pending";
  attendance: "Pending";
  createdAt: Date;
  updatedAt: Date;
}

const SLOT_MODES = ["In-Person", "Online"] as const;
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

interface BookingBody {
  slot?: unknown;
  mode?: unknown;
}

/**
 * Lists appointments for the authenticated patient session, mirroring the care
 * server's GET /api/v1/appointments response shape (each appointment carries a
 * populated doctor summary). Used as a fallback when the care server cannot be
 * reached so patients still see consultations booked through MediFlow.
 */
export async function GET() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Sign in to view your appointments." },
      { status: 401 },
    );
  }
  if (session.user.role !== "patient") {
    return NextResponse.json(
      {
        success: false,
        message: "Appointments are scoped to patient accounts.",
      },
      { status: 403 },
    );
  }

  try {
    const db = await getMediFlowDb();
    const rawAppointments = await db
      .collection<Record<string, unknown>>("appointments")
      .find({ patient: session.user.id })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    const doctorIds = new Set<string>();
    for (const appointment of rawAppointments) {
      const doctorRef = appointment.doctor;
      if (typeof doctorRef === "string") {
        doctorIds.add(doctorRef);
      } else if (doctorRef instanceof ObjectId) {
        doctorIds.add(doctorRef.toHexString());
      }
      const doctorId = appointment.doctorId;
      if (typeof doctorId === "string" && doctorId) {
        doctorIds.add(doctorId);
      }
    }

    const doctorsCollection = db.collection("doctors");
    const doctorsById = new Map<string, Record<string, unknown>>();
    for (const key of doctorIds) {
      const query = OBJECT_ID_PATTERN.test(key)
        ? { $or: [{ _id: new ObjectId(key) }, { doctorId: key }] }
        : { doctorId: key };
      const doctor = await doctorsCollection.findOne(query);
      if (doctor) {
        doctorsById.set(String(doctor._id), doctor);
        if (typeof doctor.doctorId === "string") {
          doctorsById.set(doctor.doctorId, doctor);
        }
      }
    }

    function resolveDoctor(appointment: Record<string, unknown>) {
      const doctorRef = appointment.doctor;
      const refKey =
        doctorRef instanceof ObjectId
          ? doctorRef.toHexString()
          : typeof doctorRef === "string"
            ? doctorRef
            : null;
      const doctor =
        (refKey && doctorsById.get(refKey)) ??
        (typeof appointment.doctorId === "string"
          ? doctorsById.get(appointment.doctorId)
          : undefined) ??
        null;
      if (!doctor) {
        return null;
      }
      const text = (value: unknown) =>
        typeof value === "string" ? value : "";
      return {
        _id: String(doctor._id ?? ""),
        doctorId: text(doctor.doctorId),
        name: text(doctor.name),
        specialization: text(doctor.specialization),
        qualification: text(doctor.qualification),
        hospital: text(doctor.hospital),
        profileImage:
          typeof doctor.profileImage === "string" ? doctor.profileImage : null,
      };
    }

    const data = rawAppointments.map((appointment) => ({
      _id: String(appointment._id ?? ""),
      patient:
        typeof appointment.patient === "string" ? appointment.patient : "",
      doctor: resolveDoctor(appointment),
      doctorId:
        typeof appointment.doctorId === "string" ? appointment.doctorId : "",
      slot: typeof appointment.slot === "string" ? appointment.slot : null,
      date: typeof appointment.date === "string" ? appointment.date : "",
      startTime:
        typeof appointment.startTime === "string" ? appointment.startTime : "",
      endTime: typeof appointment.endTime === "string" ? appointment.endTime : "",
      consultationFee:
        typeof appointment.consultationFee === "number"
          ? appointment.consultationFee
          : 0,
      mode: typeof appointment.mode === "string" ? appointment.mode : "In-Person",
      status: typeof appointment.status === "string" ? appointment.status : "Pending",
      attendance:
        typeof appointment.attendance === "string"
          ? appointment.attendance
          : "Pending",
      cancelledAt:
        typeof appointment.cancelledAt === "string" ? appointment.cancelledAt : null,
      createdAt:
        appointment.createdAt instanceof Date
          ? appointment.createdAt.toISOString()
          : null,
      updatedAt:
        appointment.updatedAt instanceof Date
          ? appointment.updatedAt.toISOString()
          : null,
    }));

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Patient appointments fallback failed:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Appointments could not be loaded right now.",
      },
      { status: 500 },
    );
  }
}

/**
 * Patient booking fallback. The care server remains the primary booking path;
 * this route is used when it cannot be reached. It authenticates the patient
 * session, atomically claims the slot so two patients cannot book the same one,
 * and inserts an appointment document with the same shape the care server
 * reads back for the patient appointments list.
 */
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Sign in as a patient to book a consultation." },
      { status: 401 },
    );
  }
  if (session.user.role !== "patient") {
    return NextResponse.json(
      {
        success: false,
        message: "Consultation booking is available for patient accounts only.",
      },
      { status: 403 },
    );
  }

  let body: BookingBody;
  try {
    body = (await request.json()) as BookingBody;
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request payload." },
      { status: 400 },
    );
  }

  const slotId = typeof body.slot === "string" ? body.slot.trim() : "";
  if (!OBJECT_ID_PATTERN.test(slotId)) {
    return NextResponse.json(
      { success: false, message: "A valid slot reference is required." },
      { status: 400 },
    );
  }
  const requestedMode =
    typeof body.mode === "string" &&
    (SLOT_MODES as readonly string[]).includes(body.mode)
      ? body.mode
      : null;

  try {
    const db = await getMediFlowDb();
    const slotsCollection = db.collection<SlotDocument>("slots");
    const doctorsCollection = db.collection<DoctorDocument>("doctors");

    const slot = await slotsCollection.findOne({
      _id: new ObjectId(slotId),
    });
    if (!slot) {
      return NextResponse.json(
        { success: false, message: "The selected slot no longer exists." },
        { status: 404 },
      );
    }

    const doctor = await doctorsCollection.findOne({
      doctorId: slot.doctorId,
      isVerified: true,
      isSuspended: { $ne: true },
    });
    if (!doctor) {
      return NextResponse.json(
        {
          success: false,
          message: "The specialist for this slot is not bookable.",
        },
        { status: 404 },
      );
    }

    // Claim the slot first: the conditional update guarantees only one patient
    // can ever book a given slot, even under concurrent requests.
    const claimedSlot = await slotsCollection.findOneAndUpdate(
      { _id: slot._id, isBooked: { $ne: true } },
      {
        $set: {
          isBooked: true,
          bookedBy: session.user.id,
          bookedAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );
    if (!claimedSlot) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This slot was just booked by another patient. Please pick a different time.",
        },
        { status: 409 },
      );
    }

    const mode = requestedMode
      ?? (SLOT_MODES as readonly string[]).includes(slot.mode ?? "")
        ? (requestedMode ?? slot.mode ?? "In-Person")
        : "In-Person";

    const appointment: AppointmentDocument = {
      patient: session.user.id,
      doctor: doctor._id,
      doctorId: slot.doctorId ?? doctor.doctorId ?? "",
      slot: slotId,
      date: slot.date ?? "",
      startTime: slot.startTime ?? "",
      endTime: slot.endTime ?? "",
      consultationFee:
        typeof slot.consultationFee === "number" && slot.consultationFee > 0
          ? slot.consultationFee
          : (doctor.consultationFee ?? 0),
      mode,
      status: "Pending",
      attendance: "Pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db
      .collection<AppointmentDocument>("appointments")
      .insertOne(appointment);

    return NextResponse.json({
      success: true,
      data: {
        _id: result.insertedId.toString(),
        ...appointment,
      },
    });
  } catch (error) {
    console.error("Appointment booking fallback failed:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Booking could not be completed right now. Please try again.",
      },
      { status: 500 },
    );
  }
}
