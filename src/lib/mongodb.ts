import { MongoClient } from "mongodb";

export const MEDIFLOW_DATABASE_NAME = "MediFlow";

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
  return client.db(MEDIFLOW_DATABASE_NAME);
}
