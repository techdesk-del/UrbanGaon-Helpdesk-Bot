/**
 * app/api/auth/sync/route.js
 *
 * POST /api/auth/sync
 *
 * Synchronizes user authentication events (register, login) with MongoDB.
 * - Stores/updates user profile in the `users` collection (uid, email, createdAt, lastLoginAt)
 * - Records an immutable audit log entry in the `auth_logs` collection
 */

import clientPromise from "@/lib/mongodb";

export async function POST(request) {
  try {
    const body = await request.json();
    const { uid, email, event = "login" } = body;

    if (!uid || !email) {
      return Response.json(
        { error: "UID and email are required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const client = await clientPromise;
    const db = client.db("urbangaon");
    const now = new Date();

    // 1. Upsert into `users` collection
    await db.collection("users").updateOne(
      { uid },
      {
        $set: {
          uid,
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
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local";
    const userAgent = request.headers.get("user-agent") || "unknown";

    await db.collection("auth_logs").insertOne({
      uid,
      email: cleanEmail,
      event, // "register" | "login"
      ip,
      userAgent,
      timestamp: now,
    });

    return Response.json({ success: true });
  } catch (err) {
    console.error("[auth/sync] Database error:", err.message);
    // Return 200 with error flag so client auth flow is not blocked by DB logging issues
    return Response.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
