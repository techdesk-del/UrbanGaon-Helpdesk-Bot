/**
 * app/api/auth/sync/route.js
 *
 * POST /api/auth/sync
 *
 * Synchronizes user authentication events (register, login) with MongoDB.
 * - Rate limited to prevent auth event flooding
 * - Stores/updates user profile in the `users` collection (uid, email, createdAt, lastLoginAt)
 * - Records an immutable audit log entry in the `auth_logs` collection
 */

import clientPromise from "@/lib/mongodb";
import rateLimiter, { getClientIp } from "@/lib/rateLimiter";
import { sanitizeString } from "@/lib/sanitizer";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    
    // Rate limit: 20 sync requests per minute per IP
    const rateCheck = rateLimiter.check(`auth_${ip}`, { limit: 20, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return Response.json(
        { error: "Too many authentication requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { uid, email, event = "login" } = body;

    if (!uid || !email) {
      return Response.json(
        { error: "UID and email are required." },
        { status: 400 }
      );
    }

    const cleanUid = sanitizeString(uid, 128);
    const cleanEmail = sanitizeString(email, 150).toLowerCase();
    const cleanEvent = sanitizeString(event, 20);

    const client = await clientPromise;
    const db = client.db("urbangaon");
    const now = new Date();

    // 1. Upsert into `users` collection
    await db.collection("users").updateOne(
      { uid: cleanUid },
      {
        $set: {
          uid: cleanUid,
          email: cleanEmail,
          lastLoginAt: now,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true }
    );

    // 2. Insert audit log into `auth_logs` collection
    const userAgent = sanitizeString(request.headers.get("user-agent") || "unknown", 300);

    await db.collection("auth_logs").insertOne({
      uid: cleanUid,
      email: cleanEmail,
      event: cleanEvent, // "register" | "login"
      ip,
      userAgent,
      timestamp: now,
    });

    return Response.json({ success: true });
  } catch (err) {
    console.error("[auth/sync] Database error:", err.message);
    return Response.json(
      { success: false, error: "Auth synchronization failed." },
      { status: 500 }
    );
  }
}
