import { Router } from "express";
import { uploadAttachments } from "../../middlewares/upload.middleware";
import {
  downloadElectronicAttachment,
  ensureElectronicOwned,
  removeElectronicAttachment,
  uploadElectronicAttachments,
} from "./attachmentController";

export const attachmentRoutes = Router({ mergeParams: true });

attachmentRoutes.post(
  "/",
  ensureElectronicOwned,
  uploadAttachments.array("files", 10),
  uploadElectronicAttachments,
);
attachmentRoutes.get("/:attachmentId/file", downloadElectronicAttachment);
attachmentRoutes.delete("/:attachmentId", removeElectronicAttachment);
