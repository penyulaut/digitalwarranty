import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:5000")
  .replace(/\/$/, "");

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
  headers: { Accept: "application/json" },
});

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Terjadi kesalahan yang tidak diketahui.";
}
