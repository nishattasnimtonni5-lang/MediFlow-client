import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI!);
// Database name intentionally remains "careSync" — the existing Atlas database
// backing all MediFlow collections. Renaming requires a data migration.
const db = client.db("careSync");

export const auth = betterAuth({
  database: mongodbAdapter(db),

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