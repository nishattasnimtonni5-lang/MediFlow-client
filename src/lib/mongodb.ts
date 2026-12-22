import { MongoClient } from "mongodb";

export const MEDIFLOW_DATABASE_NAME = "MediFlow";

const globalForMongo = globalThis as unknown as {
  mediFlowMongoClient?: MongoClient;
  mediFlowMongoConnectPromise?: Promise<MongoClient>;
};

function getMongoClient(): MongoClient {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI environment variable is not configured");
  }

  if (!globalForMongo.mediFlowMongoClient) {
    globalForMongo.mediFlowMongoClient = new MongoClient(
      process.env.MONGODB_URI,
    );
  }

  return globalForMongo.mediFlowMongoClient;
}

function connectMongoClient(client: MongoClient): Promise<MongoClient> {
  const pending =
    globalForMongo.mediFlowMongoConnectPromise ??
    (globalForMongo.mediFlowMongoConnectPromise = client.connect());

  return pending.finally(() => {
    if (globalForMongo.mediFlowMongoConnectPromise === pending) {
      globalForMongo.mediFlowMongoConnectPromise = undefined;
    }
  });
}

export async function ensureMediFlowMongoConnection(): Promise<void> {
  const client = getMongoClient();
  try {
    await connectMongoClient(client);
    return;
  } catch {
    if (globalForMongo.mediFlowMongoClient === client) {
      globalForMongo.mediFlowMongoClient = undefined;
    }
  }

  const retryClient = getMongoClient();
  try {
    await connectMongoClient(retryClient);
  } catch (error) {
    if (globalForMongo.mediFlowMongoClient === retryClient) {
      globalForMongo.mediFlowMongoClient = undefined;
    }
    throw error;
  }
}

export function getMediFlowDbSync() {
  return getMongoClient().db(MEDIFLOW_DATABASE_NAME);
}

export async function getMediFlowDb() {
  await ensureMediFlowMongoConnection();
  return getMediFlowDbSync();
}
