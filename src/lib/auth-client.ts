import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";

const clientBaseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.BETTER_AUTH_URL ||
      process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");

// Type-only import of the server auth instance keeps the additional user
// fields (bio, phone) typed on the client without bundling server code.
export const authClient = createAuthClient({
  baseURL: clientBaseURL,
  plugins: [inferAdditionalFields<typeof auth>()],
});
