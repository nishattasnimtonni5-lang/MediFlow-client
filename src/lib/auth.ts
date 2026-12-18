import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient, Db } from "mongodb";

let client: MongoClient | null = null;
let dbInstance: Db | null = null;

function getDb(): Db {
  if (!dbInstance) {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI environment variable is not configured");
    }
    client = new MongoClient(process.env.MONGODB_URI);
    // Database name intentionally remains "careSync" — the existing Atlas database
    // backing all MediFlow collections. Renaming requires a data migration.
    dbInstance = client.db("careSync");
  }
  return dbInstance;
}

const lazyDb = new Proxy({} as Db, {
  get(_target, prop: string | symbol) {
    return Reflect.get(getDb(), prop);
  },
}) as unknown as Db;

export const auth = betterAuth({
  database: mongodbAdapter(lazyDb),

  emailAndPassword: {
    enabled: true,
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "patient",
        input: false,
      },
      bio: {
        type: "string",
        defaultValue: "",
        input: true,
      },
      phone: {
        type: "string",
        defaultValue: "",
        input: true,
      },
    },
  },
});