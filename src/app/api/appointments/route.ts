import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth, ensureMediFlowMongoConnection } from "@/lib/auth";
import {
  BookingConflictError,
  RouteError,
  findOverlappingActiveAppointment,
  withSlotLocks,
} from "@/lib/booking-concurrency";
import { getMediFlowDb } from "@/lib/mongodb";

interface SlotDocument {
  _id: ObjectId;
  doctor?: unknown;
  doctorId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  mode?: string;
  consultationFee?: number;
  isBooked?: boolean;
}

interface DoctorDocument {
  _id: ObjectId;
  doctorId?: string;
  consultationFee?: number;
  isVerified?: boolean;
  isSuspended?: boolean;
}

interface AppointmentDocument {
  patient: ObjectId | string;
  doctor: unknown;
  doctorId: string;
  slot: ObjectId | string;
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
  date?: unknown;
  doctorId?: unknown;
}

/**
 * Lists appointments for the authenticated patient session, mirroring the care
 * server's GET /api/v1/appointments response shape (each appointment carries a
 * populated doctor summary). Used as a fallback when the care server cannot be
 * reached so patients still see consultations booked through MediFlow.
 */
export async function GET() {
  await ensureMediFlowMongoConnection();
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
    const patientIds: (string | ObjectId)[] = [session.user.id];
    if (OBJECT_ID_PATTERN.test(session.user.id)) {
      patientIds.push(new ObjectId(session.user.id));
    }
    const rawAppointments = await db
      .collection<Record<string, unknown>>("appointments")
      .find({ patient: { $in: patientIds } })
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
        appointment.patient instanceof ObjectId
          ? appointment.patient.toHexString()
          : typeof appointment.patient === "string"
            ? appointment.patient
            : "",
      doctor: resolveDoctor(appointment),
      doctorId:
        typeof appointment.doctorId === "string" ? appointment.doctorId : "",
      slot:
        appointment.slot instanceof ObjectId
          ? appointment.slot.toHexString()
          : typeof appointment.slot === "string"
            ? appointment.slot
            : null,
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
  await ensureMediFlowMongoConnection();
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
  const requestedDate =
    typeof body.date === "string" ? body.date.trim() : "";
  const requestedDoctorId =
    typeof body.doctorId === "string" ? body.doctorId.trim() : "";

  try {
    const db = await getMediFlowDb();
    const slotsCollection = db.collection<SlotDocument>("slots");
    const doctorsCollection = db.collection<DoctorDocument>("doctors");
    const appointmentsCollection =
      db.collection<AppointmentDocument>("appointments");

    const initialSlot = await slotsCollection.findOne({
      _id: new ObjectId(slotId),
    });
    if (!initialSlot) {
      return NextResponse.json(
        { success: false, message: "The selected slot no longer exists." },
        { status: 404 },
      );
    }

    if (
      requestedDoctorId &&
      initialSlot.doctorId !== requestedDoctorId
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Slot does not belong to the specified doctor",
        },
        { status: 409 },
      );
    }

    const doctor = await doctorsCollection.findOne({
      doctorId: initialSlot.doctorId,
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

    const initialDate =
      typeof initialSlot.date === "string" ? initialSlot.date.trim() : "";
    if (!initialDate) {
      return NextResponse.json(
        { success: false, message: "The selected slot no longer exists." },
        { status: 404 },
      );
    }

    const data = await withSlotLocks(db, doctor._id, [initialDate], async () => {
      const bookableDoctor = await doctorsCollection.findOne({
        _id: doctor._id,
        doctorId: doctor.doctorId,
        isVerified: true,
        isSuspended: { $ne: true },
      });
      if (!bookableDoctor) {
        throw new RouteError(
          404,
          "The specialist for this slot is no longer bookable.",
        );
      }

      // Re-read under the cross-repo doctor/date lock so booking decisions use
      // fresh slot state and share the same serialization as the Express API.
      const slot = await slotsCollection.findOne({
        _id: new ObjectId(slotId),
      });
      if (!slot) {
        throw new RouteError(404, "The selected slot no longer exists.");
      }

      const slotDate = typeof slot.date === "string" ? slot.date.trim() : "";
      const slotStart =
        typeof slot.startTime === "string" ? slot.startTime.trim() : "";
      const slotEnd =
        typeof slot.endTime === "string" ? slot.endTime.trim() : "";

      if (!slotDate || !slotStart || !slotEnd) {
        throw new BookingConflictError(
          "The selected slot is no longer available.",
        );
      }

      if (slot.doctorId !== doctor.doctorId) {
        throw new BookingConflictError(
          "Slot does not match the selected doctor.",
        );
      }

      const slotDoctorRef = slot.doctor;
      if (slotDoctorRef instanceof ObjectId) {
        if (!slotDoctorRef.equals(doctor._id)) {
          throw new BookingConflictError(
            "Slot does not match the selected doctor.",
          );
        }
      } else if (
        typeof slotDoctorRef === "string" &&
        OBJECT_ID_PATTERN.test(slotDoctorRef) &&
        slotDoctorRef.toLowerCase() !== doctor._id.toHexString()
      ) {
        throw new BookingConflictError(
          "Slot does not match the selected doctor.",
        );
      }

      if (slotDate !== initialDate) {
        throw new BookingConflictError(
          "The selected slot changed while booking was being prepared. Please try again.",
        );
      }

      if (requestedDate && requestedDate !== slotDate) {
        throw new RouteError(
          400,
          "The selected date does not match the slot date",
        );
      }

      if (slot.isBooked) {
        throw new BookingConflictError(
          "This slot was just booked by another patient. Please pick a different time.",
        );
      }

      const slotMode =
        typeof slot.mode === "string" &&
        (SLOT_MODES as readonly string[]).includes(slot.mode)
          ? (slot.mode as (typeof SLOT_MODES)[number])
          : "In-Person";
      const mode = requestedMode ?? slotMode;
      const now = new Date();
      const patientId = OBJECT_ID_PATTERN.test(session.user.id)
        ? new ObjectId(session.user.id)
        : session.user.id;

      const dbSession = db.client.startSession();
      try {
        return await dbSession.withTransaction(async () => {
          const conflict = await findOverlappingActiveAppointment(db, {
            doctor: doctor._id,
            date: slotDate,
            startTime: slotStart,
            endTime: slotEnd,
            session: dbSession,
          });
          if (conflict) {
            throw new BookingConflictError(
              "This doctor already has an overlapping booking for the selected date and time. Please choose another slot.",
            );
          }

          // Claim conditionally inside the transaction so a slot flag drift or
          // concurrent path cannot leave an appointment without the slot.
          const claimedSlot = await slotsCollection.findOneAndUpdate(
            { _id: slot._id, isBooked: { $ne: true } },
            {
              $set: {
                isBooked: true,
                bookedBy: session.user.id,
                bookedAt: now,
                updatedAt: now,
              },
            },
            { returnDocument: "after", session: dbSession },
          );
          if (!claimedSlot) {
            throw new BookingConflictError(
              "This slot was just booked by another patient. Please pick a different time.",
            );
          }

          const appointment: AppointmentDocument = {
            patient: patientId,
            doctor: doctor._id,
            doctorId: slot.doctorId ?? doctor.doctorId ?? "",
            slot: slot._id,
            date: slotDate,
            startTime: slotStart,
            endTime: slotEnd,
            consultationFee:
              typeof slot.consultationFee === "number" &&
              slot.consultationFee > 0
                ? slot.consultationFee
                : (doctor.consultationFee ?? 0),
            mode,
            status: "Pending",
            attendance: "Pending",
            createdAt: now,
            updatedAt: now,
          };

          const result = await appointmentsCollection.insertOne(appointment, {
            session: dbSession,
          });

          return {
            _id: result.insertedId.toString(),
            ...appointment,
          };
        });
      } finally {
        await dbSession.endSession();
      }
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof RouteError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.statusCode },
      );
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This slot was just booked by another patient. Please pick a different time.",
        },
        { status: 409 },
      );
    }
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
