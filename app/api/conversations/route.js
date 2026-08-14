/**
 * app/api/conversations/route.js
 *
 * GET /api/conversations
 *
 * Returns the list of all conversations for the authenticated user,
 * grouped and sorted by most recent. Used to populate the sidebar.
 *
 * Response: { conversations: [{id, title, timestamp}] }
 */

import clientPromise from "@/lib/mongodb";

export async function GET(request) {
  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) {
      return Response.json({ error: "Unauthorized." }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db("urbangaon");

    // Aggregate: group by conversationId, pick the first message as title,
    // track the most recent timestamp, sort newest first.
    const conversations = await db
      .collection("chats")
      .aggregate([
        { $match: { userId } },
        { $sort: { timestamp: 1 } },
        {
          $group: {
            _id: "$conversationId",
            title: { $first: "$conversationTitle" },
            lastTimestamp: { $last: "$timestamp" },
          },
        },
        { $sort: { lastTimestamp: -1 } },
        { $limit: 100 },
      ])
      .toArray();

    return Response.json({
      conversations: conversations.map((c) => ({
        id: c._id,
        title: c.title || "Untitled conversation",
        timestamp: c.lastTimestamp,
      })),
    });
  } catch (err) {
    console.error("[conversations] Error:", err.message);
    return Response.json(
      { error: "Failed to load conversations." },
      { status: 500 }
    );
  }
}
