import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { db } from "./db";

export const auth = betterAuth({
  databaseAdapter: mongodbAdapter(db),
  emailAndPassword: {
    enabled: true,
  },
});

