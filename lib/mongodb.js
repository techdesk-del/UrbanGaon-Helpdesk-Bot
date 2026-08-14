/**
 * lib/mongodb.js
 *
 * Exports a cached MongoClient promise so the native driver connection is
 * reused across hot reloads in development and across requests in production.
 *
 * Usage: const client = await clientPromise;
 *        const db = client.db("urbangaon");
 */

import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const options = {};

let client;
let clientPromise;

if (process.env.NODE_ENV === "development") {
  // In development, use a global variable so the connection survives
  // Next.js hot reloads (which re-execute module-level code on each change).
  if (!global._mongoClientPromise) {
    if (!uri) {
      throw new Error(
        "Please define MONGODB_URI in your .env.local file. See .env.example for details."
      );
    }
    client = new MongoClient(uri, options);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  // In production, create a fresh client once per server instance.
  // The URI check happens here so a missing var is caught on first request,
  // not at build time (which allows Vercel preview builds without env vars).
  clientPromise = Promise.resolve().then(() => {
    if (!uri) {
      throw new Error(
        "Please define MONGODB_URI in your .env.local file. See .env.example for details."
      );
    }
    const prodClient = new MongoClient(uri, options);
    return prodClient.connect();
  });
}

export default clientPromise;
