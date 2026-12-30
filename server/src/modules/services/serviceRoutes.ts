import { Router } from "express";
import { validateBody } from "../../middlewares/validate.middleware";
import { serviceInputSchema } from "../electronics/electronicsSchema";
import { addServiceLog, deleteServiceLog } from "./serviceController";

export const serviceRoutes = Router({ mergeParams: true });

serviceRoutes.post("/", validateBody(serviceInputSchema), addServiceLog);
serviceRoutes.delete("/:serviceId", deleteServiceLog);
