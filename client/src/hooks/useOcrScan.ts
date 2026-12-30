import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api";

export interface OcrReceiptData {
  name: string | null;
  brand: string | null;
  storeName: string | null;
  purchaseDate: string | null;
  purchasePrice: number | null;
}

export async function scanReceiptFile(file: File): Promise<OcrReceiptData> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<{ data: OcrReceiptData }>(
    "/ocr/scan-receipt",
    form,
    { timeout: 30_000 },
  );
  return data.data;
}

export function useOcrScan() {
  const mutation = useMutation({
    mutationFn: scanReceiptFile,
  });

  return {
    scanReceipt: mutation.mutateAsync,
    isScanning: mutation.isPending,
    ocrError: mutation.error,
    resetOcr: mutation.reset,
  };
}
