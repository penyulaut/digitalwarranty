import type { RequestHandler } from "express";
import { Electronic } from "../../models/electronicsModel.js";
import { ApiError } from "../../middlewares/error.middleware.js";
import { getObjectIdParam } from "../../utils/params.js";
import { removeStoredAttachment } from "../attachments/attachmentService.js";
import { serializeElectronic } from "./electronicsSerializer.js";
import {
  findElectronics,
  getDashboardSummary,
  getElectronic,
  type WarrantyFilter,
} from "./electronicsService.js";

const warrantyStatuses = new Set<WarrantyFilter>(["active", "expiring", "expired"]);

export const listElectronics: RequestHandler = async (request, response, next) => {
  try {
    const rawStatus = request.query.status?.toString();
    if (rawStatus && !warrantyStatuses.has(rawStatus as WarrantyFilter)) {
      throw new ApiError(400, "Filter status garansi tidak valid.");
    }

    const items = await findElectronics(response.locals.userId, {
      search: request.query.search?.toString(),
      category: request.query.category?.toString(),
      status: rawStatus as WarrantyFilter | undefined,
    });
    response.json({ data: items.map(serializeElectronic) });
  } catch (error) {
    next(error);
  }
};

export const dashboardSummary: RequestHandler = async (_request, response, next) => {
  try {
    response.json({ data: await getDashboardSummary(response.locals.userId) });
  } catch (error) {
    next(error);
  }
};

export const getElectronicById: RequestHandler = async (request, response, next) => {
  try {
    const id = getObjectIdParam(request.params.id, "ID barang");
    const item = await getElectronic(response.locals.userId, id);
    response.json({ data: serializeElectronic(item) });
  } catch (error) {
    next(error);
  }
};

export const createElectronic: RequestHandler = async (request, response, next) => {
  try {
    const item = await Electronic.create({
      ...request.body,
      userId: response.locals.userId,
    });
    response.status(201).json({ data: serializeElectronic(item) });
  } catch (error) {
    next(error);
  }
};

export const updateElectronic: RequestHandler = async (request, response, next) => {
  try {
    const id = getObjectIdParam(request.params.id, "ID barang");
    const item = await getElectronic(response.locals.userId, id);
    Object.assign(item, request.body);
    await item.save();
    response.json({ data: serializeElectronic(item) });
  } catch (error) {
    next(error);
  }
};

export const deleteElectronic: RequestHandler = async (request, response, next) => {
  try {
    const id = getObjectIdParam(request.params.id, "ID barang");
    const item = await getElectronic(response.locals.userId, id);
    await Promise.all(
      item.attachments.map((attachment) =>
        removeStoredAttachment(response.locals.userId, id, attachment.storageKey),
      ),
    );
    await item.deleteOne();
    response.status(204).end();
  } catch (error) {
    next(error);
  }
};
