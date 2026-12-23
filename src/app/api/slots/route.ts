import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth, ensureMediFlowMongoConnection } from "@/lib/auth";
import {
  RouteError,
  findOverlappingActiveAppointment,
  findOverlappingSlot,
  withSlotLocks,
} from "@/lib/booking-concurrency";
import { getMediFlowDb } from "@/lib/mongodb";

interface SlotDocument {
  _id?: unknown;
  doctor?: ObjectId;
  doctorId?: unknown;
  date?: unknown;
  startTime?: unknown;
  endTime?: unknown;
  mode?: unknown;
  consultationFee?: unknown;
  isBooked?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

interface DoctorDocument {
  _id: ObjectId;
  doctorId: string;
  consultationFee?: number;
  isVerified?: boolean;
  isSuspended?: boolean;
  userId?: string;
}

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function singleParam(searchParams: URLSearchParams, key: string): string {
  return (searchParams.get(key) ?? "").trim();
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const SLOT_MODES = ["In-Person", "Online"] as const;

async function getDoctor() {
  await ensureMediFlowMongoConnection();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return {
      response: NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 },
      ),
    };
  }
  if (session.user.role !== "doctor") {
    return {
      response: NextResponse.json(
        { success: false, message: "Doctor access required." },
        { status: 403 },
      ),
    };
  }

  const db = await getMediFlowDb();
  const doctor = await db.collection<DoctorDocument>("doctors").findOne({
    userId: session.user.id,
    isVerified: true,
    isSuspended: { $ne: true },
  });
  if (!doctor || typeof doctor.doctorId !== "string" || !doctor.doctorId) {
    return {
      response: NextResponse.json(
        { success: false, message: "A verified doctor profile is required." },
        { status: 403 },
      ),
    };
  }

  return { db, doctor };
}

function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Public slot listings require doctorId and return only unbooked slots. An
 * authenticated doctor may omit doctorId to view their own complete schedule.
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  let doctorId = singleParam(searchParams, "doctorId");
  const date = singleParam(searchParams, "date");

  if (date && !isValidDate(date)) {
    return NextResponse.json(
      { success: false, message: "The date parameter must be YYYY-MM-DD." },
      { status: 400 },
    );
  }

  try {
    let db;
    let ownSchedule = false;
    if (!doctorId) {
      const doctorSession = await getDoctor();
      if ("response" in doctorSession) {
        return doctorSession.response;
      }
      db = doctorSession.db;
      doctorId = doctorSession.doctor.doctorId;
      ownSchedule = true;
    } else {
      db = await getMediFlowDb();
    }

    if (!ownSchedule) {
      const bookableDoctor = await db.collection<DoctorDocument>("doctors").findOne({
        doctorId,
        isVerified: true,
        isSuspended: { $ne: true },
      });
      if (!bookableDoctor) {
        return NextResponse.json({ success: true, data: [] });
      }
    }

    const filter: Record<string, unknown> = {
      doctorId,
    };
    if (!ownSchedule) {
      filter.isBooked = { $ne: true };
    }
    if (date) {
      filter.date = date;
    }
    const slots = await db
      .collection<SlotDocument>("slots")
      .find(filter)
      .sort({ startTime: 1 })
      .limit(ownSchedule ? 500 : 100)
      .toArray();

    const data = slots.map((slot) => ({
      _id: String(slot._id ?? ""),
      doctorId: toText(slot.doctorId),
      date: toText(slot.date),
      startTime: toText(slot.startTime),
      endTime: toText(slot.endTime),
      mode: toText(slot.mode) || "In-Person",
      consultationFee: toNumber(slot.consultationFee),
      ...(ownSchedule ? { isBooked: slot.isBooked === true } : {}),
    }));

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Failed to list slots:", error);
    return NextResponse.json(
      { success: false, message: "Slots could not be loaded right now." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request payload." },
      { status: 400 },
    );
  }

  if (!isRecord(body)) {
    return NextResponse.json(
      { success: false, message: "Invalid request payload." },
      { status: 400 },
    );
  }
  const date = toText(body.date);
  const startTime = toText(body.startTime);
  const endTime = toText(body.endTime);
  const mode = toText(body.mode);
  const consultationFee = body.consultationFee;

  if (
    !isValidDate(date) ||
    !TIME_PATTERN.test(startTime) ||
    !TIME_PATTERN.test(endTime) ||
    endTime <= startTime ||
    !(SLOT_MODES as readonly string[]).includes(mode) ||
    typeof consultationFee !== "number" ||
    !Number.isFinite(consultationFee) ||
    consultationFee < 0
  ) {
    return NextResponse.json(
      { success: false, message: "The slot details are invalid." },
      { status: 400 },
    );
  }

  try {
    const doctorSession = await getDoctor();
    if ("response" in doctorSession) {
      return doctorSession.response;
    }
    const { db, doctor } = doctorSession;
    const data = await withSlotLocks(db, doctor._id, [date], async () => {
      const existingSlot = await findOverlappingSlot(db, {
        doctor: doctor._id,
        date,
        startTime,
        endTime,
      });
      if (existingSlot) {
        if (
          existingSlot.startTime === startTime &&
          existingSlot.endTime === endTime
        ) {
          throw new RouteError(
            409,
            "A slot already exists for this doctor at the same date and time",
          );
        }
        throw new RouteError(
          409,
          `Slot overlaps with an existing slot (${existingSlot.startTime}-${existingSlot.endTime})`,
        );
      }

      const appointmentConflict = await findOverlappingActiveAppointment(db, {
        doctor: doctor._id,
        date,
        startTime,
        endTime,
      });
      if (appointmentConflict) {
        throw new RouteError(
          409,
          "This slot overlaps an existing appointment for this doctor. Please choose another time.",
        );
      }

      const now = new Date();
      const slot = {
        doctor: doctor._id,
        doctorId: doctor.doctorId,
        date,
        startTime,
        endTime,
        consultationFee,
        mode,
        isBooked: false,
        createdAt: now,
        updatedAt: now,
      };
      const result = await db.collection("slots").insertOne(slot);

      return { _id: result.insertedId.toString(), ...slot };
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
          message: "A slot already exists for this date and start time.",
        },
        { status: 409 },
      );
    }
    console.error("Failed to create slot:", error);
    return NextResponse.json(
      { success: false, message: "The slot could not be created right now." },
      { status: 500 },
    );
  }
}
