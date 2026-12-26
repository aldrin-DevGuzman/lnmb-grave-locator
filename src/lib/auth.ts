import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

const https = (host?: string) => (host ? `https://${host}` : undefined);

async function create() {
  if (process.env.VERCEL && !process.env.BETTER_AUTH_SECRET) throw new Error("BETTER_AUTH_SECRET is not set");
  const baseURL =
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_ENV === "production" ? https(process.env.VERCEL_PROJECT_PRODUCTION_URL) : https(process.env.VERCEL_URL)) ??
    `http://localhost:${process.env.PORT ?? 3000}`;
  return betterAuth({
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET ?? "local-development-only-secret-not-for-deploys",
    trustedOrigins: [https(process.env.VERCEL_URL), https(process.env.VERCEL_BRANCH_URL)].filter((o): o is string => !!o),
    database: drizzleAdapter(await getDb(), { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    // input: false stops anyone from choosing their own role at sign-up.
    user: { additionalFields: { role: { type: "string", input: false, defaultValue: "visitor" } } },
    rateLimit: { enabled: process.env.NODE_ENV === "production", storage: "database" },
  });
}

let instance: ReturnType<typeof create> | undefined;
export function getAuth() {
  return (instance ??= create().catch((error) => {
    instance = undefined;
    throw error;
  }));
}
