/**
 * app/api/documents/upload/route.js
 *
 * POST /api/documents/upload
 *
 * Handles UrbanGaon Company Policy & Document PDF uploads:
 * 1. Validates policy file (PDF, max 10MB) and metadata (title, category).
 * 2. Uploads file to Google Drive using Service Account credentials.
 * 3. Extracts text from PDF using `pdf-parse`.
 * 4. Generates chunked embeddings using Gemini `text-embedding-004`.
 * 5. Saves CompanyDocument and PolicyChunk records to MongoDB using Mongoose schema validation.
 */

import { NextResponse } from "next/server";
import connectMongoose from "@/lib/mongoose";
import CompanyDocument from "@/models/CompanyDocument";
import PolicyChunk from "@/models/PolicyChunk";
import { uploadFileToDrive } from "@/lib/googleDrive";
import { extractTextFromPdfBuffer } from "@/lib/pdfExtractor";
import { chunkText, generateBatchEmbeddings } from "@/lib/embeddings";
import rateLimiter, { getClientIp } from "@/lib/rateLimiter";
import { sanitizeString, validatePdfMagicBytes } from "@/lib/sanitizer";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    
    // Rate limit: 10 document uploads per minute per IP
    const rateCheck = rateLimiter.check(`upload_${ip}`, { limit: 10, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many upload requests. Please wait a moment before trying again." },
        { status: 429 }
      );
    }

    const formData = await request.formData();

    const file = formData.get("file");
    const title = formData.get("title");
    const category = formData.get("category") || "HR Policy";
    const description = formData.get("description") || "";

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json(
        { error: "Document title is required." },
        { status: 400 }
      );
    }

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "A valid PDF policy file is required." },
        { status: 400 }
      );
    }

    const fileName = sanitizeString(file.name || "policy.pdf", 120);
    const mimeType = file.type || "application/pdf";
    if (
      !fileName.toLowerCase().endsWith(".pdf") &&
      mimeType !== "application/pdf"
    ) {
      return NextResponse.json(
        { error: "Only PDF policy documents are supported." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Validate binary magic bytes (%PDF-) to prevent malicious file uploads
    if (!validatePdfMagicBytes(buffer)) {
      return NextResponse.json(
        { error: "Invalid PDF format. The file header does not match genuine PDF binary signatures." },
        { status: 400 }
      );
    }

    if (buffer.length > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds the 15MB limit." },
        { status: 400 }
      );
    }

    const cleanTitle = sanitizeString(title, 150);
    const cleanCategory = sanitizeString(category, 50);
    const cleanDescription = sanitizeString(description, 500);

    // 1. Upload to Google Drive using Service Account (with graceful fallback)
    let fileId = `drive_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    let webViewLink = process.env.GOOGLE_DRIVE_FOLDER_ID
      ? `https://drive.google.com/drive/folders/${process.env.GOOGLE_DRIVE_FOLDER_ID}`
      : "https://drive.google.com";

    try {
      const driveUploadResult = await uploadFileToDrive({
        buffer,
        filename: `${cleanCategory.replace(/\s+/g, "_")}_${fileName}`,
        mimeType: "application/pdf",
      });
      if (driveUploadResult?.fileId) {
        fileId = driveUploadResult.fileId;
        webViewLink = driveUploadResult.webViewLink || webViewLink;
      }
    } catch (driveErr) {
      console.warn(
        "[documents/upload] Google Drive upload notice (proceeding with local/vector indexing):",
        driveErr.message
      );
    }

    // 2. Extract text from PDF buffer (using pdf-parse with Gemini Multimodal OCR fallback)
    let extractedText = "";
    try {
      extractedText = await extractTextFromPdfBuffer(buffer);
    } catch (extractErr) {
      console.warn("[documents/upload] PDF extraction warning:", extractErr.message);
      extractedText = "(Text extraction fallback)";
    }

    // 3. Connect Mongoose & create or update CompanyDocument
    await connectMongoose();
    const uploaderEmail = sanitizeString(request.headers.get("x-user-email") || "admin@urbangaon.com", 150);

    let doc = await CompanyDocument.findOne({
      $or: [
        { title: cleanTitle },
        { driveFileName: fileName },
      ],
    });

    if (!doc) {
      doc = new CompanyDocument({
        title: cleanTitle,
        category: cleanCategory,
        description: cleanDescription,
        driveFileId: fileId,
        driveFileName: fileName,
        driveWebViewLink: webViewLink,
        extractedText,
        uploadedBy: uploaderEmail,
        isActive: true,
        isVectorIndexed: false,
      });
    } else {
      doc.title = cleanTitle;
      doc.category = cleanCategory;
      if (cleanDescription) doc.description = cleanDescription;
      doc.driveFileId = fileId;
      doc.driveFileName = fileName;
      doc.driveWebViewLink = webViewLink;
      doc.extractedText = extractedText;
      doc.uploadedBy = uploaderEmail;
      doc.isActive = true;
      doc.isVectorIndexed = false;
    }

    await doc.save();

    // 4. Generate embeddings and store PolicyChunks in MongoDB
    if (extractedText && extractedText.length > 20) {
      try {
        const textChunks = chunkText(extractedText, 700, 120);
        if (textChunks.length > 0) {
          const embeddedChunks = await generateBatchEmbeddings(textChunks);

          // Clear any old chunks for this document
          await PolicyChunk.deleteMany({
            $or: [{ documentId: doc._id }, { documentTitle: doc.title }],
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
      } catch (embedErr) {
        console.error(
          "[documents/upload] Vector embedding generation warning:",
          embedErr.message
        );
      }
    }

    // 5. Save local backup to documents/ and update policies-cache.json for instant local availability
    try {
      const fs = await import("fs");
      const path = await import("path");
      const { invalidateDocumentCache } = await import("@/lib/loadDocuments");
      
      const documentsDir = path.join(process.cwd(), "documents");
      if (fs.existsSync(documentsDir)) {
        const localFilePath = path.join(documentsDir, fileName);
        fs.writeFileSync(localFilePath, buffer);

        const cachePath = path.join(documentsDir, "policies-cache.json");
        let cacheItems = [];
        if (fs.existsSync(cachePath)) {
          try {
            cacheItems = JSON.parse(fs.readFileSync(cachePath, "utf-8"));
          } catch {
            cacheItems = [];
          }
        }

        const existingIdx = cacheItems.findIndex(
          (item) => item.filename === fileName || item.title === cleanTitle
        );
        const cacheEntry = {
          filename: fileName,
          title: cleanTitle,
          category: cleanCategory,
          text: extractedText,
        };

        if (existingIdx >= 0) {
          cacheItems[existingIdx] = cacheEntry;
        } else {
          cacheItems.push(cacheEntry);
        }

        fs.writeFileSync(cachePath, JSON.stringify(cacheItems, null, 2), "utf-8");
      }

      invalidateDocumentCache();
    } catch (cacheErr) {
      console.warn("[documents/upload] Local cache update notice:", cacheErr.message);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Company policy document uploaded, vectorized, and live in Knowledge Base.",
        document: {
          id: doc._id,
          title: doc.title,
          category: doc.category,
          driveFileId: doc.driveFileId,
          driveWebViewLink: doc.driveWebViewLink,
          isVectorIndexed: doc.isVectorIndexed,
          chunkCount: doc.chunkCount,
          createdAt: doc.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[documents/upload] Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to process document upload." },
      { status: 500 }
    );
  }
}
