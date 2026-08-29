/**
 * lib/embeddings.js
 *
 * Vector embedding generation and RAG retrieval using Gemini's `text-embedding-004`.
 * Supports both company-wide policy search and document-specific retrieval.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import connectMongoose from "@/lib/mongoose";
import PolicyChunk from "@/models/PolicyChunk";

/**
 * Splits text into overlapping chunks.
 */
export function chunkText(text, chunkSize = 700, overlap = 120) {
  if (!text || typeof text !== "string") return [];
  const cleaned = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (cleaned.length <= chunkSize) {
    return [cleaned];
  }

  const chunks = [];
  let startIndex = 0;

  while (startIndex < cleaned.length) {
    let endIndex = startIndex + chunkSize;

    if (endIndex < cleaned.length) {
      const lastNewline = cleaned.lastIndexOf("\n", endIndex);
      const lastPeriod = cleaned.lastIndexOf(". ", endIndex);
      const lastSpace = cleaned.lastIndexOf(" ", endIndex);

      if (lastNewline > startIndex + chunkSize * 0.5) {
        endIndex = lastNewline + 1;
      } else if (lastPeriod > startIndex + chunkSize * 0.5) {
        endIndex = lastPeriod + 1;
      } else if (lastSpace > startIndex + chunkSize * 0.5) {
        endIndex = lastSpace + 1;
      }
    }

    const chunk = cleaned.slice(startIndex, endIndex).trim();
    if (chunk.length > 20) {
      chunks.push(chunk);
    }

    startIndex = endIndex - overlap;
    if (startIndex >= cleaned.length || endIndex >= cleaned.length) {
      break;
    }
  }

  return chunks;
}

/**
 * Generates a 768-dimensional embedding vector for a given text snippet.
 */
export async function generateEmbedding(text) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not defined in environment variables.");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  
  const modelsToTry = ["gemini-embedding-001", "text-embedding-004", "embedding-001"];
  let lastErr = null;

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.embedContent(text);
      if (result?.embedding?.values) {
        return result.embedding.values;
      }
    } catch (e) {
      lastErr = e;
    }
  }

  throw lastErr || new Error("Failed to generate embedding with Gemini API");
}

/**
 * Generates embeddings for multiple chunks in parallel with concurrency throttling.
 */
export async function generateBatchEmbeddings(chunks) {
  const embeddedChunks = [];
  const batchSize = 5;

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const promises = batch.map(async (content, idx) => {
      const chunkIndex = i + idx;
      const embedding = await generateEmbedding(content);
      return {
        chunkIndex,
        content,
        embedding,
        tokenCount: Math.ceil(content.length / 4),
      };
    });

    const results = await Promise.all(promises);
    embeddedChunks.push(...results);
  }

  return embeddedChunks;
}

/**
 * Cosine similarity between two float vectors.
 */
function cosineSimilarity(vecA, vecB) {
  let dotProduct = 0.0;
  let normA = 0.0;
  let normB = 0.0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Retrieves the most relevant company policy chunks for a user query (RAG).
 *
 * @param {Object} params
 * @param {string} params.query - User question
 * @param {number} [params.topK=5] - Number of top chunks to return
 * @returns {Promise<Array<{content: string, documentTitle: string, category: string, score: number}>>}
 */
export async function retrieveRelevantPolicyChunks({ query, topK = 5 }) {
  await connectMongoose();

  // 1. Generate query embedding
  const queryEmbedding = await generateEmbedding(query);

  // 2. Try Atlas Vector Search aggregation first
  try {
    const atlasResults = await PolicyChunk.aggregate([
      {
        $vectorSearch: {
          index: "vector_index",
          path: "embedding",
          queryVector: queryEmbedding,
          numCandidates: topK * 10,
          limit: topK,
        },
      },
      {
        $project: {
          _id: 1,
          content: 1,
          documentTitle: 1,
          category: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]);

    if (atlasResults && atlasResults.length > 0) {
      return atlasResults.map((r) => ({
        content: r.content,
        documentTitle: r.documentTitle,
        category: r.category,
        score: r.score || 1.0,
      }));
    }
  } catch (atlasErr) {
    console.warn(
      "[embeddings] Atlas $vectorSearch fallback to in-memory cosine ranking:",
      atlasErr.message
    );
  }

  // 3. Fallback: Exact Cosine Similarity ranking over all policy chunks in DB
  const chunks = await PolicyChunk.find({}).lean();
  if (!chunks || chunks.length === 0) {
    return [];
  }

  const scored = chunks.map((chunk) => ({
    content: chunk.content,
    documentTitle: chunk.documentTitle,
    category: chunk.category,
    chunkIndex: chunk.chunkIndex,
    score: cosineSimilarity(queryEmbedding, chunk.embedding),
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

export const retrieveRelevantChunks = retrieveRelevantPolicyChunks;
