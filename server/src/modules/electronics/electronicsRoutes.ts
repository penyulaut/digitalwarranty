import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { attachmentRoutes } from "../attachments/attachmentRoutes.js";
import { serviceRoutes } from "../services/serviceRoutes.js";
import {
  createElectronic,
  dashboardSummary,
  deleteElectronic,
  getElectronicById,
  listElectronics,
  updateElectronic,
} from "./electronicsController.js";
import {
  electronicInputSchema,
  electronicUpdateSchema,
} from "./electronicsSchema.js";

export const electronicsRoutes = Router();

electronicsRoutes.use(requireAuth);
electronicsRoutes.get("/summary", dashboardSummary);
electronicsRoutes.get("/", listElectronics);
electronicsRoutes.post("/", validateBody(electronicInputSchema), createElectronic);
electronicsRoutes.get("/:id", getElectronicById);
electronicsRoutes.patch("/:id", validateBody(electronicUpdateSchema), updateElectronic);
electronicsRoutes.delete("/:id", deleteElectronic);
electronicsRoutes.use("/:id/attachments", attachmentRoutes);
electronicsRoutes.use("/:id/services", serviceRoutes);
