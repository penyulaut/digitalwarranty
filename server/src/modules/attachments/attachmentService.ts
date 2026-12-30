import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { Types } from "mongoose";
import { attachmentDirectory } from "../../middlewares/upload.middleware.js";
import { type AttachmentFileType } from "../../models/electronicsModel.js";
import { ApiError } from "../../middlewares/error.middleware.js";
import { getElectronic } from "../electronics/electronicsService.js";

const signatures: Record<string, (header: Buffer) => boolean> = {
  "image/jpeg": (header) =>
    header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff,
  "image/png": (header) =>
    header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  "image/webp": (header) =>
    header.length >= 12 &&
    header.toString("ascii", 0, 4) === "RIFF" &&
    header.toString("ascii", 8, 12) === "WEBP",
  "application/pdf": (header) => header.toString("ascii", 0, 5) === "%PDF-",
};

export async function validateUploadedFile(file: Express.Multer.File) {
  const contents = await readFile(file.path);
  if (!signatures[file.mimetype]?.(contents.subarray(0, 12))) {
    await rm(file.path, { force: true });
    throw new ApiError(400, `Isi file ${file.originalname} tidak sesuai formatnya.`);
  }
}

export async function removeStoredAttachment(
  userId: string,
  electronicId: string,
  storageKey: string,
) {
  if (!/^[\da-f-]+\.(?:jpg|png|webp|pdf)$/i.test(storageKey)) {
    throw new ApiError(400, "Referensi lampiran tidak valid.");
  }
  const filePath = path.join(
    attachmentDirectory(userId, electronicId),
    storageKey,
  );
  await rm(filePath, { force: true });
  const directory = attachmentDirectory(userId, electronicId);
  await rm(directory, { recursive: false }).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOTEMPTY" && error.code !== "ENOENT") throw error;
  });
  const userDirectory = path.dirname(directory);
  await rm(userDirectory, { recursive: false }).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOTEMPTY" && error.code !== "ENOENT") throw error;
  });
}

export async function createAttachments(
  userId: string,
  electronicId: string,
  fileType: AttachmentFileType,
  files: Express.Multer.File[],
) {
  const electronic = await getElectronic(userId, electronicId);
  const validated: Express.Multer.File[] = [];
  try {
    for (const file of files) {
      await validateUploadedFile(file);
      validated.push(file);
    }
    for (const file of validated) {
      const attachmentId = new Types.ObjectId();
      electronic.attachments.push({
        _id: attachmentId,
        fileType,
        fileUrl: `/api/electronics/${electronicId}/attachments/${attachmentId.toString()}/file`,
        originalName: path.basename(file.originalname).slice(0, 255),
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storageKey: path.basename(file.filename),
        uploadedAt: new Date(),
      });
    }
    await electronic.save();
    return electronic;
  } catch (error) {
    await Promise.all(
      files.map((file) => rm(file.path, { force: true })),
    );
    throw error;
  }
}

export async function deleteAttachment(
  userId: string,
  electronicId: string,
  attachmentId: string,
) {
  const electronic = await getElectronic(userId, electronicId);
  const attachment = electronic.attachments.id(attachmentId);
  if (!attachment) throw new ApiError(404, "Lampiran tidak ditemukan.");
  const storageKey = attachment.storageKey;
  attachment.deleteOne();
  await electronic.save();
  await removeStoredAttachment(userId, electronicId, storageKey);
  return electronic;
}

export async function getAttachment(
  userId: string,
  electronicId: string,
  attachmentId: string,
) {
  const electronic = await getElectronic(userId, electronicId);
  const attachment = electronic.attachments.id(attachmentId);
  if (!attachment) throw new ApiError(404, "Lampiran tidak ditemukan.");
  return { electronic, attachment };
}
