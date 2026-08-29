/**
 * lib/mongoose.js
 *
 * Provides a cached Mongoose connection across hot reloads in development
 * and across serverless invocations in production (Next.js App Router).
 *
 * Security & Reliability Notes:
 * - Reuses the existing connection to prevent exhausting MongoDB Atlas connection limits.
 * - Uses strict schema validation and modern connection settings without deprecated flags.
 */

import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI && process.env.NODE_ENV !== "production") {
  console.warn(
    "[mongoose] MONGODB_URI is not defined. Ensure it is configured in .env.local"
  );
}

/**
 * Global cache for Mongoose connection.
 * In Next.js dev mode, module-level variables are re-instantiated on HMR,
 * so we attach the cache to the global object.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectMongoose() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 25,
      minPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      family: 4, // Use IPv4 to avoid DNS delay
    };

    if (!MONGODB_URI) {
      throw new Error(
        "Please define MONGODB_URI in your .env.local file. See .env.example for details."
      );
    }

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      return mongooseInstance;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default connectMongoose;
