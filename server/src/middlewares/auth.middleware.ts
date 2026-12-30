import type { RequestHandler } from "express";
import { auth } from "../config/auth.js";

declare global {
  namespace Express {
    interface Locals {
      userId: string;
    }
  }
}

export const requireAuth: RequestHandler = async (request, response, next) => {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user?.id) {
      response.status(401).json({ message: "Silakan masuk untuk melanjutkan." });
      return;
    }

    response.locals.userId = session.user.id;
    next();
  } catch (error) {
    next(error);
  }
};
