/**
 * models/CompanyDocument.js
 *
 * Mongoose schema and model for UrbanGaon Company Policies & Documents.
 *
 * Purpose:
 * Stores company policies, guidelines, SOPs, and manuals uploaded to Google Drive.
 * Keeps a cached copy of extracted text in MongoDB to avoid repeated Drive API calls.
 */

import mongoose from "mongoose";

const CompanyDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Document title is required"],
      trim: true,
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: ["HR Policy", "IT Guidelines", "Leave & Attendance", "Benefits & Referral", "Operations", "General"],
      default: "HR Policy",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    driveFileId: {
      type: String,
      required: [true, "Google Drive fileId is required"],
      unique: true,
      trim: true,
      index: true,
    },
    driveFileName: {
      type: String,
      trim: true,
      default: "policy.pdf",
    },
    driveWebViewLink: {
      type: String,
      trim: true,
      default: "",
    },
    extractedText: {
      type: String,
      default: "",
      select: true,
    },
    isVectorIndexed: {
      type: Boolean,
      default: false,
      index: true,
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
    uploadedBy: {
      type: String,
      trim: true,
      default: "admin@urbangaon.com",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.CompanyDocument ||
  mongoose.model("CompanyDocument", CompanyDocumentSchema);
