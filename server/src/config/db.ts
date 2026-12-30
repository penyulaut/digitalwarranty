import dotenv from "dotenv";
import mongoose from "mongoose";
import { MongoClient } from "mongodb";

dotenv.config();

const rawMongoUri = process.env.MONGODB_URI ?? process.env.MONGO_URI;

if (!rawMongoUri) {
  throw new Error("MONGODB_URI (or MONGO_URI) must be configured.");
}

const mongoUri: string = rawMongoUri;
const mongoClient = new MongoClient(mongoUri);
export const db = mongoClient.db();

export async function connectDB() {
  await Promise.all([mongoClient.connect(), mongoose.connect(mongoUri)]);
  console.log("MongoDB connected successfully.");
}

export async function disconnectDB() {
  await Promise.all([mongoose.disconnect(), mongoClient.close()]);
}
