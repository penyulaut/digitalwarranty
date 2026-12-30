import type { RequestHandler } from "express";
import { ApiError } from "../../middlewares/error.middleware.js";
import { scanReceiptImage } from "./ocrService.js";

export const scanReceipt: RequestHandler = async (request, response, next) => {
  try {
    const file = request.file;
    if (!file) {
      throw new ApiError(400, "Unggah foto struk terlebih dahulu (JPG, PNG, atau WebP).");
    }

    const result = await scanReceiptImage(file.buffer, file.mimetype);
    response.json({ data: result });
  } catch (error) {
    next(error);
  }
};
