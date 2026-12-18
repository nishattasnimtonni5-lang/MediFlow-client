/**
 * Removes verification artifacts created while testing the patient booking
 * flow: test patient accounts (user/session/account), their appointments, and
 * booked-slot markers on seeded slots. Run with:
 *   node --env-file=.env scripts/cleanup-verification.mjs
 */
import { MongoClient, ObjectId } from "mongodb";

const TEST_EMAILS = [
  "navbar-check-92077@example.com",
  "slot-check-25541@example.com",
  "slot-check-88108@example.com",
];

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  // Database name intentionally remains "careSync": it holds the existing
  // collections whose test artifacts this script removes.
  const db = client.db("careSync");

  const users = await db
    .collection("user")
    .find({ email: { $in: TEST_EMAILS } })
    .project({ _id: 1, email: 1 })
    .toArray();

  const idStrings = [];
  const idVariants = [];
  for (const user of users) {
    const idString = String(user._id);
    idStrings.push(idString);
    idVariants.push(user._id, new ObjectId(idString));
    console.log("removing user", user.email, idString);
  }

  if (idVariants.length > 0) {
    const sessions = await db
      .collection("session")
      .deleteMany({ userId: { $in: idVariants } });
    const accounts = await db
      .collection("account")
      .deleteMany({ userId: { $in: idVariants } });
    const removedUsers = await db
      .collection("user")
      .deleteMany({ _id: { $in: idVariants } });
    const removedAppointments = await db
      .collection("appointments")
      .deleteMany({ patient: { $in: idStrings } });
    console.log("sessions removed:", sessions.deletedCount);
    console.log("accounts removed:", accounts.deletedCount);
    console.log("users removed:", removedUsers.deletedCount);
    console.log("test appointments removed:", removedAppointments.deletedCount);
  }

  const slotResets = await db.collection("slots").updateMany(
    { isBooked: true, bookedBy: { $in: idStrings } },
    {
      $unset: { bookedBy: "", bookedAt: "" },
      $set: { isBooked: false, updatedAt: new Date() },
    },
  );
  console.log("slots unbooked:", slotResets.matched);

  console.log(
    "booked slots remaining:",
    await db.collection("slots").countDocuments({ isBooked: true }),
  );
  console.log(
    "appointments remaining:",
    await db.collection("appointments").countDocuments({}),
  );
  console.log(
    "slots total:",
    await db.collection("slots").countDocuments({}),
  );
  await client.close();
}

main().catch((error) => {
  console.error("Cleanup failed:", error);
  process.exit(1);
});
