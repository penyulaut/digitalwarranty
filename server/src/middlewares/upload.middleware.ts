import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import multer from "multer";
import type { Request } from "express";
import { ApiError } from "./error.middleware.js";
import { getObjectIdParam } from "../utils/params.js";

export const uploadDirectory = path.resolve(process.cwd(), "uploads");

const extensionsByMimeType: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

function safeSegment(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export function attachmentDirectory(userId: string, electronicId: string) {
  return path.join(
    uploadDirectory,
    safeSegment(userId),
    safeSegment(electronicId),
  );
}

const storage = multer.diskStorage({
  destination(request: Request, _file, callback) {
    const userId = (request.res?.locals as { userId?: string } | undefined)?.userId;
    if (!userId) {
      callback(new ApiError(401, "Autentikasi diperlukan untuk mengunggah file."), "");
      return;
    }
    try {
      const electronicId = getObjectIdParam(request.params.id, "ID barang");
      const directory = attachmentDirectory(userId, electronicId);
      mkdirSync(directory, { recursive: true });
      callback(null, directory);
    } catch (error) {
      callback(error instanceof Error ? error : new ApiError(400, "ID barang tidak valid."), "");
    }
  },
  filename(_request, file, callback) {
    const extension = extensionsByMimeType[file.mimetype];
    if (!extension) {
      callback(new ApiError(400, "Format file tidak didukung."), "");
      return;
    }
    callback(null, `${randomUUID()}${extension}`);
  },
});

export const uploadAttachments = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter(_request, file, callback) {
    if (!extensionsByMimeType[file.mimetype]) {
      callback(new ApiError(400, "Format file harus JPG, PNG, WebP, atau PDF."));
      return;
    }
    callback(null, true);
  },
});

export const attachmentMimeTypes = Object.keys(extensionsByMimeType);
