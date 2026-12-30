import "dotenv/config";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { allowedOrigins, auth } from "./config/auth.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { startWarrantyCron } from "./jobs/warrantyCron.js";
import { electronicsRoutes } from "./modules/electronics/electronicsRoutes.js";
import { ocrRoutes } from "./modules/ocr/ocrRoutes.js";

const app = express();
const allowedOriginSet = new Set(allowedOrigins);
const port = Number(process.env.PORT ?? 5000);

app.disable("x-powered-by");
app.use((request, response, next) => {
  const origin = request.headers.origin;
  const isAllowedOrigin =
    typeof origin === "string" && allowedOriginSet.has(origin);
  if (isAllowedOrigin) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Access-Control-Allow-Credentials", "true");
    response.setHeader("Vary", "Origin");
    response.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization",
    );
    response.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, PATCH, DELETE, OPTIONS",
    );
  }
  if (request.method === "OPTIONS") {
    response.sendStatus(isAllowedOrigin ? 204 : 403);
    return;
  }
  next();
});

// Ensure MongoDB is connected on serverless cold starts (cached on warm invocations).
app.use((_request, _response, next) => {
  connectDB().then(() => next(), next);
});

const authHandler = toNodeHandler(auth);
app.all("/api/auth", authHandler);
app.all("/api/auth/*splat", authHandler);
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_request, response) => response.json({ status: "ok" }));
app.use("/api/electronics", electronicsRoutes);
app.use("/api/ocr", ocrRoutes);
app.use((_request, response) => {
  response.status(404).json({ message: "Endpoint tidak ditemukan." });
});
app.use(errorHandler);

async function start() {
  await connectDB();
  if (!process.env.VERCEL) {
    await startWarrantyCron();
  }
  const server = app.listen(port, () => {
    console.log(`Server listening on port ${port}.`);
  });

  const shutdown = () => {
    server.close(() => {
      void disconnectDB().then(() => process.exit(0));
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

if (!process.env.VERCEL) {
  start().catch((error: unknown) => {
    console.error("Server startup failed:", error);
    process.exitCode = 1;
  });
}

export default app;
