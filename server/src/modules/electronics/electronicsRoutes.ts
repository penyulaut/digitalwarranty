import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { validateBody } from "../../middlewares/validate.middleware";
import { attachmentRoutes } from "../attachments/attachmentRoutes";
import { serviceRoutes } from "../services/serviceRoutes";
import {
  createElectronic,
  dashboardSummary,
  deleteElectronic,
  getElectronicById,
  listElectronics,
  updateElectronic,
} from "./electronicsController";
import {
  electronicInputSchema,
  electronicUpdateSchema,
} from "./electronicsSchema";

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
