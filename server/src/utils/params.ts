import { Types } from "mongoose";
import { ApiError } from "../middlewares/error.middleware.js";

export function getRouteParam(
  value: string | string[] | undefined,
  label = "ID",
): string {
  const param = Array.isArray(value) ? value[0] : value;
  if (!param) throw new ApiError(400, `${label} tidak valid.`);
  return param;
}

export function getObjectIdParam(
  value: string | string[] | undefined,
  label = "ID",
): string {
  const param = getRouteParam(value, label);
  if (!Types.ObjectId.isValid(param)) {
    throw new ApiError(400, `${label} tidak valid.`);
  }
  return param;
}
