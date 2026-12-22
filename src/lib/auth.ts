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

const defaultProductionOrigin = "https://medi-flow-client.vercel.app";

function normalizeOrigin(value?: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    return new URL(withProtocol).origin;
  } catch {
    return null;
  }
}

const envExtraOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || "")
  .split(",")
  .map((entry) => normalizeOrigin(entry))
  .filter((origin): origin is string => Boolean(origin));

const configuredOrigins = [
  "http://localhost:3000",
  "http://localhost:*",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:*",
  defaultProductionOrigin,
  "https://*.vercel.app",
  normalizeOrigin(process.env.BETTER_AUTH_URL),
  normalizeOrigin(process.env.NEXT_PUBLIC_BETTER_AUTH_URL),
  normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL),
  normalizeOrigin(process.env.VERCEL_URL),
  normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL),
  ...envExtraOrigins,
].filter((origin): origin is string => Boolean(origin));

const trustedOrigins = Array.from(new Set(configuredOrigins));

const allowedHosts = Array.from(
  new Set([
    "localhost:3000",
    "localhost:*",
    "127.0.0.1:3000",
    "127.0.0.1:*",
    "medi-flow-client.vercel.app",
    "*.vercel.app",
    ...trustedOrigins
      .filter((origin) => !origin.includes("*"))
      .map((origin) => new URL(origin).host),
  ])
);

const fallbackBaseURL =
  normalizeOrigin(process.env.BETTER_AUTH_URL) ||
  normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL) ||
  normalizeOrigin(process.env.VERCEL_URL) ||
  "http://localhost:3000";

export const auth = betterAuth({
  baseURL: {
    allowedHosts,
    fallback: fallbackBaseURL,
    protocol: "auto",
  },
  trustedOrigins,
  database: mongodbAdapter(lazyDb),

  emailAndPassword: {
    enabled: true,
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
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