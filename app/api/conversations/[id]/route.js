/**
 * app/api/conversations/[id]/route.js
 *
 * GET /api/conversations/:id
 *
 * Returns the full message history for a single conversation.
 * Each MongoDB document stores one user+bot exchange, so we
 * expand them into a flat message array for the client.
 *
 * Response: { messages: [{role, content, needsHR?, userMessage?}] }
 */

import clientPromise from "@/lib/mongodb";

export async function GET(request, { params }) {
  try {
    const userId = request.headers.get("x-user-id");
    const userEmail = (request.headers.get("x-user-email") || "").toLowerCase().trim();
    if (!userId && !userEmail) {
      return Response.json({ error: "Unauthorized." }, { status: 401 });
    }

    // params is a Promise in Next.js 15+
    const { id } = await params;
    

    const client = await clientPromise;
    const db = client.db("urbangaon");

    const matchFilter = userEmail
      ? { conversationId: id, $or: [{ userId }, { userEmail }] }
      : { conversationId: id, userId };

    const chats = await db
      .collection("chats")
      .find(matchFilter)
      .sort({ timestamp: 1 })
      .toArray();

    // Each DB document is one exchange (user message + bot reply).
    // Expand into the flat [{role, content}] format the chat UI expects.
    const messages = [];
    for (const chat of chats) {
      messages.push({ role: "user", content: chat.userMessage });
      messages.push({
        role: "assistant",
        content: chat.botReply,
        needsHR: chat.needsHR,
        userMessage: chat.userMessage, // stored so WhatsApp button can pre-fill
      });
    }

    return Response.json({ messages });
  } catch (err) {
    console.error("[conversations/[id]]", err.message);
    return Response.json(
      { error: "Failed to load conversation." },
      { status: 500 }
    );
  }
}
