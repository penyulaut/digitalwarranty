import { Router } from "express";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { serviceInputSchema } from "../electronics/electronicsSchema.js";
import { addServiceLog, deleteServiceLog } from "./serviceController.js";

export const serviceRoutes = Router({ mergeParams: true });

serviceRoutes.post("/", validateBody(serviceInputSchema), addServiceLog);
serviceRoutes.delete("/:serviceId", deleteServiceLog);
