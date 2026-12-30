import { createAuthClient } from "better-auth/react";
import { API_URL } from "./api";

const authBaseUrl =
  API_URL && /^https?:\/\//i.test(API_URL)
    ? API_URL.replace(/\/api$/, "")
    : window.location.origin;

export const authClient = createAuthClient({
  baseURL: authBaseUrl,
  fetchOptions: { credentials: "include" },
});
