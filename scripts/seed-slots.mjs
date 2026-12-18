/**
 * Seeds publishable consultation slots for every verified MediFlow specialist.
 *
 * Usage: node --env-file=.env scripts/seed-slots.mjs
 *
 * The script is idempotent: a slot is only inserted when no slot already exists
 * for the same doctorId + date + startTime, so re-running it tops up future
 * dates without duplicating or overwriting existing availability.
 */
import { MongoClient } from "mongodb";

const SLOT_TEMPLATES = [
  { startTime: "09:00", endTime: "09:30", mode: "In-Person" },
  { startTime: "13:30", endTime: "14:00", mode: "Online" },
  { startTime: "17:00", endTime: "17:45", mode: "In-Person" },
];

const DAY_COUNT = 7;

function localDateKey(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }
  const client = new MongoClient(uri);
  await client.connect();
  // Database name intentionally remains "careSync": it holds the existing
  // doctors/slots/appointments collections this script seeds.
  const db = client.db("careSync");
  const doctorsCollection = db.collection("doctors");
  const slotsCollection = db.collection("slots");

  const doctors = await doctorsCollection
    .find(
      { isVerified: true, isSuspended: { $ne: true } },
      { projection: { doctorId: 1, consultationFee: 1 } },
    )
    .toArray();  if (doctors.length === 0) {
    console.log("No verified specialists found; nothing to seed.");
    await client.close();
    return;
  }

  let inserted = 0;
  let skipped = 0;
  const report = [];

  for (const doctor of doctors) {
    const doctorId = doctor.doctorId;
    if (typeof doctorId !== "string" || doctorId.trim() === "") {
      continue;
    }
    let doctorInserted = 0;
    for (let offset = 0; offset < DAY_COUNT; offset += 1) {
      const date = localDateKey(offset);
      for (const template of SLOT_TEMPLATES) {
        // `doctor` is the canonical slot reference required by the unique index
        // doctor_1_date_1_startTime_1; doctorId is kept as a readable copy.
        const exists = await slotsCollection.findOne({
          doctor: doctor._id,
          date,
          startTime: template.startTime,
        });
        if (exists) {
          skipped += 1;
          continue;
        }
        const now = new Date();
        await slotsCollection.insertOne({
          doctor: doctor._id,
          doctorId,
          date,
          startTime: template.startTime,
          endTime: template.endTime,
          consultationFee:
            typeof doctor.consultationFee === "number"
              ? doctor.consultationFee
              : 0,
          mode: template.mode,
          isBooked: false,
          createdAt: now,
          updatedAt: now,
        });
        inserted += 1;
        doctorInserted += 1;
      }
    }
    report.push(`${doctorId}: ${doctorInserted} slots`);
  }

  console.log(`Seeded ${inserted} slots (${skipped} already existed).`);
  console.log(report.join("\n"));
  await client.close();
}

main().catch((error) => {
  console.error("Slot seeding failed:", error);
  process.exit(1);
});
