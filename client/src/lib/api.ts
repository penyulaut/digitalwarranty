import axios from "axios";

const rawApiUrl = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/$/, "");

export const API_URL = rawApiUrl;
export const API_BASE_URL = rawApiUrl
  ? rawApiUrl.endsWith("/api")
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : "/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { Accept: "application/json" },
});

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Terjadi kesalahan yang tidak diketahui.";
}
