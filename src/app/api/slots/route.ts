import { NextRequest, NextResponse } from "next/server";
import { getMediFlowDb } from "@/lib/mongodb";

interface SlotDocument {
  _id?: unknown;
  doctor?: unknown;
  doctorId?: unknown;
  date?: unknown;
  startTime?: unknown;
  endTime?: unknown;
  mode?: unknown;
  consultationFee?: unknown;
  isBooked?: unknown;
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

/**
 * Read-only public slot listing backed directly by the MediFlow MongoDB
 * database. It returns the same success/data envelope the care server uses, so
 * the booking flow can fall back to this route when the care server slots API is
 * unreachable. Only unbooked slots for the requested specialist and date are
 * returned; booked slots are filtered out.
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const doctorId = singleParam(searchParams, "doctorId");
  const date = singleParam(searchParams, "date");

  if (!doctorId) {
    return NextResponse.json(
      { success: false, message: "A doctorId query parameter is required." },
      { status: 400 },
    );
  }
  if (date && !DATE_PATTERN.test(date)) {
    return NextResponse.json(
      { success: false, message: "The date parameter must be YYYY-MM-DD." },
      { status: 400 },
    );
  }

  try {
    const db = await getMediFlowDb();
    const filter: Record<string, unknown> = {
      doctorId,
      isBooked: { $ne: true },
    };
    if (date) {
      filter.date = date;
    }
    const slots = await db
      .collection<SlotDocument>("slots")
      .find(filter)
      .sort({ startTime: 1 })
      .limit(100)
      .toArray();

    const data = slots.map((slot) => ({
      _id: String(slot._id ?? ""),
      doctorId: toText(slot.doctorId),
      date: toText(slot.date),      startTime: toText(slot.startTime),
      endTime: toText(slot.endTime),
      mode: toText(slot.mode) || "In-Person",
      consultationFee: toNumber(slot.consultationFee),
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
