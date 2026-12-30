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

let connectionPromise: Promise<void> | null = null;

export async function connectDB() {
  if (!connectionPromise) {
    connectionPromise = Promise.all([
      mongoClient.connect(),
      mongoose.connect(mongoUri),
    ])
      .then(() => {
        console.log("MongoDB connected successfully.");
      })
      .catch((error) => {
        connectionPromise = null;
        throw error;
      });
  }
  await connectionPromise;
}

export async function disconnectDB() {
  connectionPromise = null;
  await Promise.all([mongoose.disconnect(), mongoClient.close()]);
}
