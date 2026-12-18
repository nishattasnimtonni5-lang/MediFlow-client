import { MongoClient } from "mongodb";

const globalForMongo = globalThis as unknown as {
  mediFlowMongoClientPromise?: Promise<MongoClient>;
};

function getMongoClientPromise(): Promise<MongoClient> {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI environment variable is not configured");
  }

  if (!globalForMongo.mediFlowMongoClientPromise) {
    const client = new MongoClient(process.env.MONGODB_URI);
    globalForMongo.mediFlowMongoClientPromise = client.connect();
  }

  return globalForMongo.mediFlowMongoClientPromise;
}

export async function getMediFlowDb() {
  const client = await getMongoClientPromise();
  // The Atlas database is intentionally still named "careSync": it holds the
  // existing doctors/slots/appointments/user collections this app reads.
  // Renaming it requires a database migration, not a code change.
  return client.db("careSync");
}
