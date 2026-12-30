import { z } from "zod";

const optionalText = (maxLength: number) =>
  z.string().trim().max(maxLength).optional().nullable();

export const electronicInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  brand: optionalText(120),
  modelNumber: optionalText(120),
  serialNumber: optionalText(120),
  purchaseDate: z.coerce.date(),
  purchasePrice: z.number().min(0).nullable().optional(),
  warrantyDurationMonths: z.number().int().min(0).max(120),
  storeName: optionalText(120),
  location: optionalText(120),
  notes: optionalText(2000),
});

export const electronicUpdateSchema = electronicInputSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Setidaknya satu kolom harus diperbarui.",
);

export const serviceInputSchema = z.object({
  serviceDate: z.coerce.date(),
  description: z.string().trim().min(1).max(2000),
  cost: z.number().min(0).nullable().optional(),
  serviceCenter: optionalText(120),
});

export const attachmentTypeSchema = z.enum([
  "product_photo",
  "receipt",
  "warranty_card",
  "other",
]);
