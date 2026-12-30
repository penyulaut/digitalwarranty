import type { RequestHandler } from "express";
import { rm } from "node:fs/promises";
import path from "node:path";
import { attachmentDirectory } from "../../middlewares/upload.middleware.js";
import { ApiError } from "../../middlewares/error.middleware.js";
import { getObjectIdParam } from "../../utils/params.js";
import { getElectronic } from "../electronics/electronicsService.js";
import { attachmentTypeSchema } from "../electronics/electronicsSchema.js";
import { serializeElectronic } from "../electronics/electronicsSerializer.js";
import {
  createAttachments,
  deleteAttachment,
  getAttachment,
} from "./attachmentService.js";

export const ensureElectronicOwned: RequestHandler = async (
  request,
  response,
  next,
) => {
  try {
    const electronicId = getObjectIdParam(request.params.id, "ID barang");
    await getElectronic(response.locals.userId, electronicId);
    next();
  } catch (error) {
    next(error);
  }
};

export const uploadElectronicAttachments: RequestHandler = async (
  request,
  response,
  next,
) => {
  const files = (request.files as Express.Multer.File[] | undefined) ?? [];
  try {
    const electronicId = getObjectIdParam(request.params.id, "ID barang");
    const parsedType = attachmentTypeSchema.safeParse(request.body.fileType);
    if (!parsedType.success) throw new ApiError(400, "Jenis lampiran tidak valid.");
    if (!files.length) throw new ApiError(400, "Pilih setidaknya satu file.");
    const electronic = await createAttachments(
      response.locals.userId,
      electronicId,
      parsedType.data,
      files,
    );
    response.status(201).json({ data: serializeElectronic(electronic) });
  } catch (error) {
    await Promise.all(files.map((file) => rm(file.path, { force: true })));
    next(error);
  }
};

export const removeElectronicAttachment: RequestHandler = async (
  request,
  response,
  next,
) => {
  try {
    const electronicId = getObjectIdParam(request.params.id, "ID barang");
    const attachmentId = getObjectIdParam(request.params.attachmentId, "ID lampiran");
    const electronic = await deleteAttachment(
      response.locals.userId,
      electronicId,
      attachmentId,
    );
    response.json({ data: serializeElectronic(electronic) });
  } catch (error) {
    next(error);
  }
};

export const downloadElectronicAttachment: RequestHandler = async (
  request,
  response,
  next,
) => {
  try {
    const electronicId = getObjectIdParam(request.params.id, "ID barang");
    const attachmentId = getObjectIdParam(request.params.attachmentId, "ID lampiran");
    const { attachment } = await getAttachment(
      response.locals.userId,
      electronicId,
      attachmentId,
    );
    const filePath = path.join(
      attachmentDirectory(response.locals.userId, electronicId),
      attachment.storageKey,
    );
    const disposition = request.query.download === "1" ? "attachment" : "inline";
    const safeName = attachment.originalName.replace(/["\\\r\n]/g, "_");
    const encodedName = encodeURIComponent(attachment.originalName);
    response
      .type(attachment.mimeType)
      .set("X-Content-Type-Options", "nosniff")
      .set(
        "Content-Disposition",
        `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodedName}`,
      )
      .sendFile(filePath, (error) => {
        if (error && !response.headersSent) next(error);
      });
  } catch (error) {
    next(error);
  }
};
