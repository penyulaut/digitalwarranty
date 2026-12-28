import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db";
import { electronicsRoutes } from "./modules/electronics/electronicsRoutes";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth";

dotenv.config();
const app = express();
const PORT = process.env.PORT;

app.use("/api/auth", toNodeHandler(auth));
app.use(express.json());
app.use("/api/electronics", electronicsRoutes);

const server = app.listen(PORT, () => {
  connectDB();
  console.log(`Server is running on port ${PORT}`);
});

