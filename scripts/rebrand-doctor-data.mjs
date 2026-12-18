/**
 * Rebrands stored specialist data from CareSync to MediFlow (hospital names,
 * display names, bios, qualifications, specializations). Run with:
 *   node --env-file=.env scripts/rebrand-doctor-data.mjs
 */
import { MongoClient } from "mongodb";

const BRAND_PATTERN = /care-?sync/i;

function rebrand(value) {
  if (typeof value !== "string") {
    return value;
  }
  return value
    .replace(/CareSync/g, "MediFlow")
    .replace(/careSync/g, "MediFlow")
    .replace(/caresync/g, "mediflow");
}

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db("careSync");
  const doctors = await db
    .collection("doctors")
    .find(
      {},
      {
        projection: {
          doctorId: 1,
          name: 1,
          hospital: 1,
          bio: 1,
          qualification: 1,
          specialization: 1,
        },
      },
    )
    .toArray();

  const counts = { hospital: 0, name: 0, bio: 0, other: 0 };
  for (const doctor of doctors) {
    const set = {};
    if (typeof doctor.hospital === "string" && BRAND_PATTERN.test(doctor.hospital)) {
      set.hospital = rebrand(doctor.hospital);
      counts.hospital += 1;
    }
    if (typeof doctor.name === "string" && BRAND_PATTERN.test(doctor.name)) {
      set.name = rebrand(doctor.name);
      counts.name += 1;
    }
    if (typeof doctor.bio === "string" && BRAND_PATTERN.test(doctor.bio)) {
      set.bio = rebrand(doctor.bio);
      counts.bio += 1;
    }
    if (
      (typeof doctor.qualification === "string" &&
        BRAND_PATTERN.test(doctor.qualification)) ||
      (typeof doctor.specialization === "string" &&
        BRAND_PATTERN.test(doctor.specialization))
    ) {
      set.qualification = rebrand(doctor.qualification);
      set.specialization = rebrand(doctor.specialization);
      counts.other += 1;
    }
    if (Object.keys(set).length > 0) {
      set.updatedAt = new Date();
      await db.collection("doctors").updateOne({ _id: doctor._id }, { $set: set });
    }
  }
  console.log("updated doctors:", JSON.stringify(counts));

  const filter = {
    $or: [
      { hospital: { $regex: BRAND_PATTERN } },
      { name: { $regex: BRAND_PATTERN } },
      { bio: { $regex: BRAND_PATTERN } },
      { qualification: { $regex: BRAND_PATTERN } },
    ],
  };
  console.log(
    "doctor fields with caresync remaining:",
    await db.collection("doctors").countDocuments(filter),
  );
  console.log(
    "hospitals:",
    JSON.stringify(await db.collection("doctors").distinct("hospital")),
  );
  for (const name of [
    "appointments",
    "slots",
    "prescriptions",
    "supportTickets",
    "user",
  ]) {
    console.log(name, "docs:", await db.collection(name).countDocuments({}));
  }
  await client.close();
}

main().catch((error) => {
  console.error("Rebrand failed:", error);
  process.exit(1);
});
