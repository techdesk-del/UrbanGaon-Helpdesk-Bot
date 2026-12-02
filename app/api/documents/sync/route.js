/**
 * app/api/documents/sync/route.js
 *
 * POST /api/documents/sync — Synchronize all policy PDF documents from Google Drive
 * into MongoDB Atlas and index them with Gemini vector embeddings (RAG).
 *
 * GET /api/documents/sync — Quick status check of Drive sync status and diff.
 */

import { NextResponse } from "next/server";
import connectMongoose from "@/lib/mongoose";
import CompanyDocument from "@/models/CompanyDocument";
import PolicyChunk from "@/models/PolicyChunk";
import { listFilesInDriveFolder, getFileBufferFromDrive } from "@/lib/googleDrive";
import { extractTextFromPdfBuffer } from "@/lib/pdfExtractor";
import { chunkText, generateBatchEmbeddings } from "@/lib/embeddings";
import { sanitizeString, validatePdfMagicBytes } from "@/lib/sanitizer";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Allow up to 60s for batch PDF processing & embeddings

function inferCategoryFromFilename(filename) {
  const lower = filename.toLowerCase();
  if (lower.includes("referral") || lower.includes("bonus") || lower.includes("benefit")) {
    return "Benefits & Referral";
  }
  if (lower.includes("leave") || lower.includes("attendance") || lower.includes("holiday")) {
    return "Leave & Attendance";
  }
  if (lower.includes("post-sale") || lower.includes("postsales") || lower.includes("installment") || lower.includes("operation")) {
    return "Operations";
  }
  if (lower.includes("it") || lower.includes("security") || lower.includes("password") || lower.includes("device")) {
    return "IT Guidelines";
  }
  return "HR Policy";
}

function inferTitleFromFilename(filename) {
  return filename
    .replace(/\.pdf$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function POST(request) {
  try {
    const url = new URL(request.url);
    const forceReindex = url.searchParams.get("force") === "true";

    await connectMongoose();

    const driveFolderId = (process.env.GOOGLE_DRIVE_FOLDER_ID || "").trim();
    if (!driveFolderId) {
      return NextResponse.json(
        { error: "GOOGLE_DRIVE_FOLDER_ID is not configured in .env.local" },
        { status: 500 }
      );
    }

    // 1. Fetch all files from designated Google Drive Folder
    const driveFiles = await listFilesInDriveFolder(driveFolderId);
    const pdfFiles = driveFiles.filter(
      (f) =>
        f.name.toLowerCase().endsWith(".pdf") ||
        f.mimeType === "application/pdf"
    );

    if (pdfFiles.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No PDF documents found in the Google Drive folder.",
        totalFound: 0,
        syncedCount: 0,
        skippedCount: 0,
        files: [],
      });
    }

    const results = {
      totalFound: pdfFiles.length,
      syncedCount: 0,
      skippedCount: 0,
      files: [],
      errors: [],
    };

    for (const driveFile of pdfFiles) {
      const fileName = driveFile.name;
      const fileId = driveFile.id;
      const webViewLink =
        driveFile.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;

      try {
        // Check if document already exists by driveFileId or by filename
        let doc = await CompanyDocument.findOne({
          $or: [
            { driveFileId: fileId },
            { driveFileName: fileName },
          ],
        });

        // If already indexed and not forcing re-index, skip
        if (doc && doc.isVectorIndexed && doc.chunkCount > 0 && !forceReindex) {
          // Ensure driveFileId is updated to the actual real drive file ID if it was a fallback ID
          if (doc.driveFileId !== fileId) {
            doc.driveFileId = fileId;
            doc.driveWebViewLink = webViewLink;
            await doc.save();
          }

          results.skippedCount++;
          results.files.push({
            id: doc._id,
            name: fileName,
            title: doc.title,
            status: "already_indexed",
            chunkCount: doc.chunkCount,
          });
          continue;
        }

        // 2. Download file buffer from Google Drive
        console.log(`[sync/route] Downloading and parsing "${fileName}" (ID: ${fileId})...`);
        const buffer = await getFileBufferFromDrive(fileId);

        if (!buffer || buffer.length === 0) {
          throw new Error("Downloaded empty buffer from Google Drive");
        }

        if (!validatePdfMagicBytes(buffer)) {
          throw new Error("File buffer does not contain genuine PDF binary signatures (%PDF-)");
        }

        // 3. Extract text from PDF buffer
        const extractedText = await extractTextFromPdfBuffer(buffer);
        if (!extractedText || extractedText.trim().length < 20) {
          throw new Error("Could not extract readable text from PDF (document may be scanned/image-only)");
        }

        const title = doc?.title || inferTitleFromFilename(fileName);
        const category = doc?.category || inferCategoryFromFilename(fileName);

        // 4. Create or update CompanyDocument in MongoDB
        if (!doc) {
          doc = new CompanyDocument({
            title: sanitizeString(title, 150),
            category: sanitizeString(category, 50),
            description: `Auto-synchronized from Google Drive: ${fileName}`,
            driveFileId: fileId,
            driveFileName: fileName,
            driveWebViewLink: webViewLink,
            extractedText,
            uploadedBy: "system@urbangaon.com",
            isActive: true,
            isVectorIndexed: false,
          });
        } else {
          doc.title = sanitizeString(title, 150);
          doc.category = sanitizeString(category, 50);
          doc.driveFileId = fileId;
          doc.driveFileName = fileName;
          doc.driveWebViewLink = webViewLink;
          doc.extractedText = extractedText;
          doc.isActive = true;
          doc.isVectorIndexed = false;
        }

        await doc.save();

        // 5. Chunk and generate embeddings
        const textChunks = chunkText(extractedText, 700, 120);
        if (textChunks.length > 0) {
          const embeddedChunks = await generateBatchEmbeddings(textChunks);

          // Remove any old chunks for this document
          await PolicyChunk.deleteMany({
            $or: [
              { documentId: doc._id },
              { driveFileId: fileId },
            ],
          });

          const chunkDocs = embeddedChunks.map((c) => ({
            documentId: doc._id,
            driveFileId: fileId,
            documentTitle: doc.title,
            category: doc.category,
            chunkIndex: c.chunkIndex,
            content: c.content,
            embedding: c.embedding,
            tokenCount: c.tokenCount,
          }));

          await PolicyChunk.insertMany(chunkDocs);

          doc.isVectorIndexed = true;
          doc.chunkCount = chunkDocs.length;
          await doc.save();
        }

        results.syncedCount++;
        results.files.push({
          id: doc._id,
          name: fileName,
          title: doc.title,
          category: doc.category,
          status: "synced_and_indexed",
          chunkCount: doc.chunkCount,
        });
      } catch (fileErr) {
        console.error(`[sync/route] Error syncing file "${fileName}":`, fileErr.message);
        results.errors.push({
          name: fileName,
          error: fileErr.message,
        });
      }
    }

    try {
      const { invalidateDocumentCache } = await import("@/lib/loadDocuments");
      invalidateDocumentCache();
    } catch {}

    return NextResponse.json({
      success: true,
      message: `Google Drive sync completed. ${results.syncedCount} synced/indexed, ${results.skippedCount} up to date.`,
      ...results,
    });
  } catch (err) {
    console.error("[sync/route] POST Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to synchronize documents from Google Drive" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await connectMongoose();
    const driveFolderId = (process.env.GOOGLE_DRIVE_FOLDER_ID || "").trim();
    if (!driveFolderId) {
      return NextResponse.json(
        { error: "GOOGLE_DRIVE_FOLDER_ID is not configured in .env.local" },
        { status: 500 }
      );
    }

    const driveFiles = await listFilesInDriveFolder(driveFolderId);
    const pdfFiles = driveFiles.filter(
      (f) =>
        f.name.toLowerCase().endsWith(".pdf") ||
        f.mimeType === "application/pdf"
    );

    const existingDocs = await CompanyDocument.find({ isActive: true })
      .select("title driveFileId driveFileName isVectorIndexed chunkCount updatedAt")
      .lean();

    const existingMap = new Map();
    for (const d of existingDocs) {
      if (d.driveFileId) existingMap.set(d.driveFileId, d);
      if (d.driveFileName) existingMap.set(d.driveFileName, d);
    }

    const comparison = pdfFiles.map((df) => {
      const matched = existingMap.get(df.id) || existingMap.get(df.name);
      return {
        name: df.name,
        id: df.id,
        size: df.size,
        modifiedTime: df.modifiedTime,
        status: matched?.isVectorIndexed ? "synced" : "pending_sync",
        chunkCount: matched?.chunkCount || 0,
      };
    });

    const pendingCount = comparison.filter((c) => c.status === "pending_sync").length;

    return NextResponse.json({
      driveFolderId,
      totalDrivePdfs: pdfFiles.length,
      pendingSyncCount: pendingCount,
      files: comparison,
    });
  } catch (err) {
    console.error("[sync/route] GET Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to inspect Drive sync status" },
      { status: 500 }
    );
  }
}
