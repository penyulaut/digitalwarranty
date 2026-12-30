import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { db } from "./db";

const secret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL;
const clientURL = process.env.CLIENT_URL ?? "http://localhost:5173";

if (!secret || secret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
}

if (!baseURL) {
  throw new Error("BETTER_AUTH_URL must be configured.");
}

export const auth = betterAuth({
  baseURL,
  secret,
  database: mongodbAdapter(db),
  trustedOrigins: [clientURL],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
});
