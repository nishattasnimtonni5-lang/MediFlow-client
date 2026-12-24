/**
 * Ensures verified doctor records have a searchable city. Only missing/empty
 * city values are filled so existing admin-managed locations are preserved.
 * Run with:
 *   node --env-file=.env --env-file=.env.local scripts/backfill-doctor-cities.mjs
 */
import { MongoClient } from "mongodb";

const DOCTOR_CITIES = {
  DOC001: "Dhaka",
  DOC002: "Dhaka",
  DOC003: "Dhaka",
  DOC004: "Chattogram",
  DOC005: "Sylhet",
  DOC006: "Rajshahi",
  DOC007: "Khulna",
  DOC008: "Rangpur",
  DOC009: "Chattogram",
  DOC010: "Dhaka",
  DOC011: "Dhaka",
};

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db("MediFlow");
  const doctors = db.collection("doctors");

  let citiesUpdated = 0;
  for (const [doctorId, city] of Object.entries(DOCTOR_CITIES)) {
    const result = await doctors.updateOne(
      {
        doctorId,
        $or: [
          { city: { $exists: false } },
          { city: null },
          { city: "" },
        ],
      },
      { $set: { city, updatedAt: new Date() } },
    );
    citiesUpdated += result.modifiedCount;
  }

  const medicineResult = await doctors.updateMany(
    { specialization: { $regex: /^medicine$/i } },
    { $set: { specialization: "General Medicine", updatedAt: new Date() } },
  );

  const summary = await doctors
    .find(
      {},
      {
        projection: {
          _id: 0,
          doctorId: 1,
          specialization: 1,
          hospital: 1,
          city: 1,
        },
      },
    )
    .sort({ doctorId: 1 })
    .toArray();
  const missingCities = await doctors.countDocuments({
    $or: [{ city: { $exists: false } }, { city: null }, { city: "" }],
  });

  console.log(
    JSON.stringify(
      {
        citiesUpdated,
        specializationsUpdated: medicineResult.modifiedCount,
        missingCities,
        cities: await doctors.distinct("city"),
        doctors: summary,
      },
      null,
      2,
    ),
  );
  await client.close();
}

main().catch((error) => {
  console.error("Doctor city backfill failed:", error);
  process.exit(1);
});
