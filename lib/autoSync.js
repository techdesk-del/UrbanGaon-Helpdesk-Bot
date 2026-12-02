/**
 * lib/autoSync.js
 *
 * Real-time Background Synchronization Service for Google Drive & Local Documents.
 * Automatically discovers, parses (with Gemini Multimodal OCR), and indexes new policy PDFs.
 */

import connectMongoose from "./mongoose.js";
import CompanyDocument from "../models/CompanyDocument.js";
import PolicyChunk from "../models/PolicyChunk.js";
import { listFilesInDriveFolder, getFileBufferFromDrive } from "./googleDrive.js";
import { extractTextFromPdfBuffer } from "./pdfExtractor.js";
import { chunkText, generateBatchEmbeddings } from "./embeddings.js";
import { sanitizeString } from "./sanitizer.js";
import { invalidateDocumentCache } from "./loadDocuments.js";

let lastSyncAttempt = 0;
let isSyncInProgress = false;
const SYNC_THROTTLE_MS = 2 * 60 * 1000; // Check at most once every 2 minutes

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

/**
 * Checks Google Drive for any new or unindexed PDF documents and indexes them.
 * Runs 100% non-blocking in background.
 */
export async function triggerBackgroundDriveSync(force = false) {
  const now = Date.now();
  if (!force && (isSyncInProgress || now - lastSyncAttempt < SYNC_THROTTLE_MS)) {
    return;
  }

  // Detach immediately from current tick
  setTimeout(async () => {
    if (isSyncInProgress) return;
    isSyncInProgress = true;
    lastSyncAttempt = Date.now();

    try {
      const driveFolderId = (process.env.GOOGLE_DRIVE_FOLDER_ID || "").trim();
      if (!driveFolderId) {
        isSyncInProgress = false;
        return;
      }

      await connectMongoose();
      const driveFiles = await getCachedDriveFiles(driveFolderId);

    const pdfFiles = driveFiles.filter(
      (f) => f.name.toLowerCase().endsWith(".pdf") || f.mimeType === "application/pdf"
    );

    if (pdfFiles.length === 0) {
      isSyncInProgress = false;
      return;
    }

    // Check which files are not yet in MongoDB or have empty text / 0 chunks
    for (const driveFile of pdfFiles) {
      const fileName = driveFile.name;
      const fileId = driveFile.id;
      const webViewLink = driveFile.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;

      const existing = await CompanyDocument.findOne({
        $or: [{ driveFileId: fileId }, { driveFileName: fileName }],
      });

      // If document already exists with substantial text and vector chunks, skip
      if (
        existing &&
        existing.isVectorIndexed &&
        existing.chunkCount > 0 &&
        existing.extractedText &&
        existing.extractedText.length > 100 &&
        !force
      ) {
        continue;
      }

      console.log(`[autoSync] Auto-indexing new or incomplete document from Drive: "${fileName}"...`);
      const buffer = await getFileBufferFromDrive(fileId);
      if (!buffer || buffer.length === 0) continue;

      // Extract text with OCR fallback
      const extractedText = await extractTextFromPdfBuffer(buffer);
      if (!extractedText || extractedText.trim().length < 20) continue;

      const title = existing?.title || inferTitleFromFilename(fileName);
      const category = existing?.category || inferCategoryFromFilename(fileName);

      let doc = existing;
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
        doc.extractedText = extractedText;
        doc.driveFileId = fileId;
        doc.driveFileName = fileName;
        doc.driveWebViewLink = webViewLink;
        doc.isActive = true;
      }

      await doc.save();

      // Chunk and embed
      const textChunks = chunkText(extractedText, 700, 120);
      if (textChunks.length > 0) {
        const embeddedChunks = await generateBatchEmbeddings(textChunks);

        await PolicyChunk.deleteMany({
          $or: [{ documentId: doc._id }, { driveFileId: fileId }],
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
        console.log(`[autoSync] Successfully indexed ${chunkDocs.length} chunks for "${doc.title}".`);
      }

      invalidateDocumentCache();
    }
  } catch (err) {
    console.warn("[autoSync] Background sync notice:", err.message);
  } finally {
    isSyncInProgress = false;
  }
  }, 0);
}
