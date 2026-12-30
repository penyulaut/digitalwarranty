import type { RequestHandler } from "express";
import { ApiError } from "../../middlewares/error.middleware.js";
import { getObjectIdParam } from "../../utils/params.js";
import { getElectronic } from "../electronics/electronicsService.js";
import { serializeElectronic } from "../electronics/electronicsSerializer.js";

export const addServiceLog: RequestHandler = async (request, response, next) => {
  try {
    const electronicId = getObjectIdParam(request.params.id, "ID barang");
    const electronic = await getElectronic(response.locals.userId, electronicId);
    electronic.serviceLogs.push(request.body);
    await electronic.save();
    response.status(201).json({ data: serializeElectronic(electronic) });
  } catch (error) {
    next(error);
  }
};

export const deleteServiceLog: RequestHandler = async (request, response, next) => {
  try {
    const electronicId = getObjectIdParam(request.params.id, "ID barang");
    const serviceId = getObjectIdParam(request.params.serviceId, "ID riwayat servis");
    const electronic = await getElectronic(response.locals.userId, electronicId);
    const service = electronic.serviceLogs.id(serviceId);
    if (!service) throw new ApiError(404, "Riwayat servis tidak ditemukan.");
    service.deleteOne();
    await electronic.save();
    response.json({ data: serializeElectronic(electronic) });
  } catch (error) {
    next(error);
  }
};
