/**
 * lib/loadDocuments.js
 *
 * Loads company policy documents for UrbanGaon Assist.
 *
 * Strategy for 100% Serverless (Vercel) Compatibility:
 * 1. Checks for pre-extracted `documents/policies-cache.json` (instant, zero-dependency).
 * 2. If not present, dynamically parses any `.pdf` files in `/documents`.
 * 3. Results are cached in a module-level variable across serverless invocations.
 */

import fs from "fs";
import path from "path";

// In-memory cache with short TTL (10 seconds) to ensure real-time updates when new files are added
let cachedDocumentText = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 10 * 1000; // 10 seconds

export function invalidateDocumentCache() {
  cachedDocumentText = null;
  lastCacheTime = 0;
}

export async function getDocumentText(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedDocumentText !== null && now - lastCacheTime < CACHE_TTL_MS) {
    return cachedDocumentText;
  }

  const documentsDir = path.join(process.cwd(), "documents");
  const documentSections = new Map(); // filename -> text

  // 1. Read pre-extracted policies-cache.json if present
  const cachePath = path.join(documentsDir, "policies-cache.json");
  if (fs.existsSync(cachePath)) {
    try {
      const raw = fs.readFileSync(cachePath, "utf-8");
      const items = JSON.parse(raw);
      if (Array.isArray(items)) {
        for (const item of items) {
          if (item && item.filename && item.text) {
            documentSections.set(
              item.filename,
              `--- [Official Policy] ${item.title || item.filename} ---\n${item.text.trim()}`
            );
          }
        }
      }
    } catch (err) {
      console.warn("[loadDocuments] Failed to read policies-cache.json:", err.message);
    }
  }

  // 2. Discover any additional .pdf files in /documents not yet in cache
  let pdfFiles = [];
  try {
    if (fs.existsSync(documentsDir)) {
      pdfFiles = fs
        .readdirSync(documentsDir)
        .filter((file) => file.toLowerCase().endsWith(".pdf"));
    }
  } catch (err) {
    console.warn("[loadDocuments] Error reading documents directory:", err.message);
  }

  // Parse any PDF files that are not already present from the cache
  const uncachedPdfs = pdfFiles.filter((f) => !documentSections.has(f));

  if (uncachedPdfs.length > 0) {
    try {
      const { extractTextFromPdfBuffer } = await import("./pdfExtractor.js");

      for (const filename of uncachedPdfs) {
        const filePath = path.join(documentsDir, filename);
        try {
          const buffer = fs.readFileSync(filePath);
          const text = await extractTextFromPdfBuffer(buffer);
          if (text && text.trim().length > 20) {
            documentSections.set(
              filename,
              `--- [Local Document] ${filename} ---\n${text.trim()}`
            );
          }
        } catch (err) {
          console.error(`[loadDocuments] Failed to parse ${filename}:`, err.message);
        }
      }
    } catch (importErr) {
      console.error("[loadDocuments] Could not load PDF parser:", importErr.message);
    }
  }

  if (documentSections.size === 0) {
    cachedDocumentText = "(No policy documents available.)";
  } else {
    cachedDocumentText = Array.from(documentSections.values()).join("\n\n");
  }

  lastCacheTime = now;
  return cachedDocumentText;
}

