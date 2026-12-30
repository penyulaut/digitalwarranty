import { z } from "zod";
import { categories } from "./electronics";

export const loginSchema = z.object({
  email: z.string().trim().email("Masukkan alamat email yang valid."),
  password: z.string().min(8, "Password minimal 8 karakter."),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80, "Nama maksimal 80 karakter."),
  email: z.string().trim().email("Masukkan alamat email yang valid."),
  password: z.string().min(8, "Password minimal 8 karakter."),
});

export const assetFormSchema = z.object({
  name: z.string().trim().min(1, "Nama barang wajib diisi.").max(120, "Nama barang maksimal 120 karakter."),
  category: z.enum(categories, { error: "Pilih kategori barang." }),
  brand: z.string().trim().max(120, "Merek maksimal 120 karakter."),
  model_number: z.string().trim().max(120, "Nomor model maksimal 120 karakter."),
  serial_number: z.string().trim().max(120, "Nomor seri maksimal 120 karakter."),
  purchase_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal pembelian tidak valid."),
  purchase_price: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (!Number.isNaN(Number(value)) && Number(value) >= 0),
      "Harga pembelian harus angka 0 atau lebih.",
    ),
  warranty_duration_months: z
    .string()
    .trim()
    .refine((value) => value !== "" && /^\d+$/.test(value), "Durasi garansi harus bilangan bulat.")
    .refine(
      (value) => Number(value) >= 0 && Number(value) <= 120,
      "Durasi garansi harus antara 0 hingga 120 bulan.",
    ),
  store_name: z.string().trim().max(120, "Nama toko maksimal 120 karakter."),
  location: z.string().trim().max(120, "Lokasi maksimal 120 karakter."),
  notes: z.string().trim().max(2000, "Catatan maksimal 2000 karakter."),
});

export const serviceFormSchema = z.object({
  service_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal servis tidak valid."),
  description: z.string().trim().min(1, "Deskripsi servis wajib diisi.").max(2000, "Deskripsi maksimal 2000 karakter."),
  cost: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (!Number.isNaN(Number(value)) && Number(value) >= 0),
      "Biaya harus angka 0 atau lebih.",
    ),
  service_center: z.string().trim().max(120, "Tempat servis maksimal 120 karakter."),
});
