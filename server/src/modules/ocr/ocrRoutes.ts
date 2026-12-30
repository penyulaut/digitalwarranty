import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { ApiError } from "../../middlewares/error.middleware.js";
import { scanReceipt } from "./ocrController.js";

const ALLOWED_OCR_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ocrUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_request, file, callback) {
    if (!ALLOWED_OCR_MIME_TYPES.has(file.mimetype)) {
      callback(new ApiError(400, "Format foto struk harus JPG, PNG, atau WebP."));
      return;
    }
    callback(null, true);
  },
});

export const ocrRoutes = Router();

ocrRoutes.use(requireAuth);
ocrRoutes.post("/scan-receipt", ocrUpload.single("file"), scanReceipt);
