import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { db } from "./db.js";

function normalizeOrigin(value?: string) {
  return value?.trim().replace(/\/$/, "");
}

function getAllowedOrigins() {
  const candidates = [
    "http://localhost:5173",
    normalizeOrigin(process.env.CLIENT_URL),
    process.env.VERCEL_URL ? `https://${normalizeOrigin(process.env.VERCEL_URL)}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL)}`
      : undefined,
  ];
  return Array.from(new Set(candidates.filter((origin): origin is string => Boolean(origin))));
}

const secret = process.env.BETTER_AUTH_SECRET;
const vercelOrigin = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL)}`
  : process.env.VERCEL_URL
    ? `https://${normalizeOrigin(process.env.VERCEL_URL)}`
    : undefined;
const baseURL = normalizeOrigin(process.env.BETTER_AUTH_URL) ?? vercelOrigin;

if (!secret || secret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
}

if (!baseURL) {
  throw new Error("BETTER_AUTH_URL must be configured.");
}

export const allowedOrigins = getAllowedOrigins();

export const auth = betterAuth({
  baseURL,
  secret,
  database: mongodbAdapter(db),
  trustedOrigins: allowedOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
});
