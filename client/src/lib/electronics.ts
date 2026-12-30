import imageCompression from "browser-image-compression";
import {
  Camera,
  Headphones,
  Laptop,
  Package,
  Smartphone,
  Tv,
  Wind,
} from "lucide-react";
import type {
  Asset,
  AssetValues,
  AttachmentType,
  Category,
  CategoryArtwork,
  CategoryIconMap,
  WarrantyState,
} from "../types/electronics";

export const THEME_STORAGE_KEY = "electronics-vault-theme";
export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_COMPRESSED_SIZE = 1024 * 1024;

export const categories = [
  "Laptop",
  "Smartphone",
  "Audio",
  "TV",
  "Peralatan Rumah",
  "Kamera",
  "Tablet",
  "Lainnya",
] as const;

export const attachmentLabels: Record<AttachmentType, string> = {
  product_photo: "Foto produk",
  receipt: "Struk pembelian",
  warranty_card: "Kartu garansi",
  other: "Lainnya",
};

export const categoryIcons: CategoryIconMap = {
  Laptop,
  Smartphone,
  Audio: Headphones,
  TV: Tv,
  "Peralatan Rumah": Wind,
  Kamera: Camera,
  Tablet: Package,
  Lainnya: Package,
};

export const categoryArt: Record<Category, CategoryArtwork> = {
  Laptop: { background: "#e8eaf2", color: "#59647c" },
  Smartphone: { background: "#ece8e3", color: "#827b74" },
  Audio: { background: "#eee9e4", color: "#70665e" },
  TV: { background: "#e7ebed", color: "#5c6870" },
  "Peralatan Rumah": { background: "#e8e9e4", color: "#69735e" },
  Kamera: { background: "#eae8e6", color: "#5f5d5b" },
  Tablet: { background: "#e9e8f4", color: "#666080" },
  Lainnya: { background: "#eef2f7", color: "#64748b" },
};

export function dateOnly(value: string) {
  if (!value) return "";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  if (match) return match[1];
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, "0")}-${String(parsed.getUTCDate()).padStart(2, "0")}`;
}

export function localDateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dateOffset(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

export function addMonths(dateValue: string, months: number) {
  const normalized = dateOnly(dateValue);
  const [year, month, day] = normalized.split("-").map(Number);
  const result = new Date(year, month - 1, 1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return localDateString(result);
}

export function dayDifference(dateValue: string) {
  const normalized = dateOnly(dateValue);
  if (!normalized) return 0;
  const [year, month, day] = normalized.split("-").map(Number);
  const [todayYear, todayMonth, todayDay] = localDateString(new Date()).split("-").map(Number);
  return Math.round(
    (Date.UTC(year, month - 1, day) -
      Date.UTC(todayYear, todayMonth - 1, todayDay)) /
      86_400_000,
  );
}

export function warrantyStatus(asset: Asset): {
  key: WarrantyState;
  label: string;
  days: number;
} {
  const days = dayDifference(asset.warranty_expiry_date);
  if (days < 0) return { key: "expired", label: "Kedaluwarsa", days };
  if (days <= 30) return { key: "expiring", label: "Hampir habis", days };
  return { key: "active", label: "Aktif", days };
}

export function formatMoney(value: number | null) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  const normalized = dateOnly(value);
  if (!normalized) return "—";
  const [year, month, day] = normalized.split("-").map(Number);
  return new Intl.DateTimeFormat(
    "id-ID",
    options ?? { day: "numeric", month: "short", year: "numeric" },
  ).format(new Date(year, month - 1, day));
}

export function isImageAttachment(attachment: { mime_type?: string; url: string | null }) {
  return Boolean(
    attachment.url &&
      (attachment.mime_type?.startsWith("image/") ||
        attachment.url.startsWith("data:image")),
  );
}

export function withDownloadParam(url: string) {
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}download=1`;
}

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "EV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function makeId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
}

export async function compressImage(file: File) {
  return imageCompression(file, {
    maxSizeMB: MAX_COMPRESSED_SIZE / (1024 * 1024),
    maxWidthOrHeight: 1920,
    useWebWorker: true,
  });
}

export function emptyValues(): AssetValues {
  return {
    name: "",
    category: "" as Category,
    brand: "",
    model_number: "",
    serial_number: "",
    purchase_date: dateOffset(0),
    purchase_price: "",
    warranty_duration_months: "12",
    store_name: "",
    location: "",
    notes: "",
  };
}

export function valuesFromAsset(asset: Asset): AssetValues {
  return {
    name: asset.name,
    category: asset.category,
    brand: asset.brand ?? "",
    model_number: asset.model_number ?? "",
    serial_number: asset.serial_number ?? "",
    purchase_date: dateOnly(asset.purchase_date),
    purchase_price: asset.purchase_price?.toString() ?? "",
    warranty_duration_months: asset.warranty_duration_months.toString(),
    store_name: asset.store_name ?? "",
    location: asset.location ?? "",
    notes: asset.notes ?? "",
  };
}

export function valuesFromForm(form: HTMLFormElement): AssetValues {
  const formData = new FormData(form);
  return {
    name: String(formData.get("name") ?? "").trim(),
    category: String(formData.get("category") ?? "") as Category,
    brand: String(formData.get("brand") ?? "").trim(),
    model_number: String(formData.get("model_number") ?? "").trim(),
    serial_number: String(formData.get("serial_number") ?? "").trim(),
    purchase_date: String(formData.get("purchase_date") ?? ""),
    purchase_price: String(formData.get("purchase_price") ?? ""),
    warranty_duration_months: String(formData.get("warranty_duration_months") ?? ""),
    store_name: String(formData.get("store_name") ?? "").trim(),
    location: String(formData.get("location") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
  };
}
