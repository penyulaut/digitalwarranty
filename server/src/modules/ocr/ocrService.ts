import { z } from "zod";
import { ApiError } from "../../middlewares/error.middleware.js";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const optionalOcrText = z
  .string()
  .trim()
  .max(120)
  .nullable()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

export const ocrResultSchema = z.object({
  name: optionalOcrText,
  brand: optionalOcrText,
  storeName: optionalOcrText,
  purchaseDate: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((value) => {
      if (!value || !datePattern.test(value)) return null;
      const parsed = new Date(`${value}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime())) return null;
      return value;
    }),
  purchasePrice: z
    .union([z.number(), z.string()])
    .nullable()
    .optional()
    .transform((value) => {
      if (value === null || value === undefined || value === "") return null;
      const normalized =
        typeof value === "number"
          ? value
          : Number(value.replace(/[^\d.]/g, ""));
      if (!Number.isFinite(normalized) || normalized < 0) return null;
      return Math.round(normalized);
    }),
});

export type OcrReceiptResult = z.infer<typeof ocrResultSchema>;

const imageSignatures: Record<string, (header: Buffer) => boolean> = {
  "image/jpeg": (header) =>
    header.length >= 3 &&
    header[0] === 0xff &&
    header[1] === 0xd8 &&
    header[2] === 0xff,
  "image/png": (header) =>
    header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  "image/webp": (header) =>
    header.length >= 12 &&
    header.toString("ascii", 0, 4) === "RIFF" &&
    header.toString("ascii", 8, 12) === "WEBP",
};

export function validateReceiptImage(buffer: Buffer, mimeType: string) {
  const matcher = imageSignatures[mimeType];
  if (!matcher || !matcher(buffer.subarray(0, 12))) {
    throw new ApiError(400, "Isi file gambar struk tidak valid atau format tidak didukung.");
  }
}

const EXTRACTION_PROMPT = [
  "Analyze this purchase receipt image and extract structured data for an electronics warranty vault.",
  "Return ONLY valid JSON with these exact keys:",
  '- "name": primary electronics product name (string or null)',
  '- "brand": product brand/manufacturer if clearly visible (string or null)',
  '- "storeName": merchant/store/e-commerce name (string or null)',
  '- "purchaseDate": purchase date formatted as YYYY-MM-DD (string or null)',
  '- "purchasePrice": total paid price for the item or receipt as a plain integer without currency symbols or thousands separators (number or null)',
  "If a field cannot be determined reliably, return null for that field.",
].join("\n");

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: { message?: string };
}

function parseJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    throw new ApiError(502, "Hasil ekstraksi OCR tidak dapat dibaca. Coba foto struk yang lebih jelas.");
  }
}

export async function scanReceiptImage(
  buffer: Buffer,
  mimeType: string,
): Promise<OcrReceiptResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      "Fitur OCR belum dikonfigurasi. Tambahkan GEMINI_API_KEY pada server/.env untuk mengaktifkan Scan Struk otomatis.",
    );
  }

  validateReceiptImage(buffer, mimeType);

  const model = (process.env.GEMINI_MODEL ?? "gemini-2.0-flash").trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: EXTRACTION_PROMPT },
              {
                inlineData: {
                  mimeType,
                  data: buffer.toString("base64"),
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
    });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    throw new ApiError(
      504,
      isTimeout
        ? "Pemindaian struk melebihi batas waktu. Silakan coba lagi."
        : "Tidak dapat terhubung ke layanan OCR.",
    );
  }

  const payload = (await response.json().catch(() => null)) as GeminiResponse | null;
  if (!response.ok) {
    const detail = payload?.error?.message;
    console.error("Gemini OCR error:", response.status, detail);
    throw new ApiError(
      502,
      "Layanan OCR gagal memproses gambar struk. Silakan coba lagi atau isi secara manual.",
    );
  }

  const rawText = payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!rawText) {
    throw new ApiError(
      422,
      "Tidak ada teks terstruktur yang terdeteksi dari gambar struk.",
    );
  }

  const parsedJson = parseJsonObject(rawText);
  const validated = ocrResultSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new ApiError(
      502,
      "Format data hasil OCR tidak valid. Silakan isi data secara manual.",
    );
  }

  return validated.data;
}
