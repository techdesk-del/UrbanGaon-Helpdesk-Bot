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

// Module-level cache — populated on first call, reused on subsequent calls.
let cachedDocumentText = null;

export async function getDocumentText() {
  if (cachedDocumentText !== null) {
    return cachedDocumentText;
  }

  const documentsDir = path.join(process.cwd(), "documents");

  // Strategy 1: Check for pre-built JSON cache
  const cachePath = path.join(documentsDir, "policies-cache.json");
  if (fs.existsSync(cachePath)) {
    try {
      const raw = fs.readFileSync(cachePath, "utf-8");
      const items = JSON.parse(raw);
      if (Array.isArray(items) && items.length > 0) {
        cachedDocumentText = items
          .map((item) => `--- ${item.filename} ---\n${item.text}`)
          .join("\n\n");
        return cachedDocumentText;
      }
    } catch (err) {
      console.warn("[loadDocuments] Failed to read policies-cache.json:", err.message);
    }
  }

  // Strategy 2: Dynamic PDF parsing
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

  if (pdfFiles.length === 0) {
    cachedDocumentText =
      "(No policy documents loaded yet. Please add PDF files to the /documents folder and redeploy.)";
    return cachedDocumentText;
  }

  const sections = [];

  try {
    const { PDFParse } = await import("pdf-parse");

    for (const filename of pdfFiles) {
      const filePath = path.join(documentsDir, filename);
      let parser = null;
      try {
        const buffer = fs.readFileSync(filePath);
        parser = new PDFParse({ data: buffer });
        const result = await parser.getText();
        sections.push(`--- ${filename} ---\n${result.text.trim()}`);
      } catch (err) {
        console.error(`[loadDocuments] Failed to parse ${filename}:`, err.message);
        sections.push(`--- ${filename} ---\n(Failed to parse this document.)`);
      } finally {
        if (parser && typeof parser.destroy === "function") {
          await parser.destroy().catch(() => {});
        }
      }
    }
  } catch (importErr) {
    console.error("[loadDocuments] Could not load PDF parser:", importErr.message);
  }

  cachedDocumentText =
    sections.length > 0
      ? sections.join("\n\n")
      : "(No policy documents available.)";

  return cachedDocumentText;
}
