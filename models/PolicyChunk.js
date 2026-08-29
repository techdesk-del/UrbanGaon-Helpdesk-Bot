/**
 * models/PolicyChunk.js
 *
 * Mongoose schema and model for Company Policy Vector Chunks.
 *
 * Purpose:
 * Stores 768-dimensional float embeddings from Gemini `text-embedding-004`
 * for Atlas Vector Search RAG across all UrbanGaon company policies.
 */

import mongoose from "mongoose";

const PolicyChunkSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CompanyDocument",
      required: [true, "CompanyDocument reference is required"],
      index: true,
    },
    driveFileId: {
      type: String,
      required: true,
      index: true,
    },
    documentTitle: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      default: "General",
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: [true, "Chunk text content is required"],
    },
    tokenCount: {
      type: Number,
      default: 0,
    },
    embedding: {
      type: [Number], // 768-dimensional float vector for Gemini text-embedding-004
      required: true,
      select: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast retrieval and deletion by document
PolicyChunkSchema.index({ documentId: 1, chunkIndex: 1 });

export default mongoose.models.PolicyChunk ||
  mongoose.model("PolicyChunk", PolicyChunkSchema);
