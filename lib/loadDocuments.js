/**
 * lib/loadDocuments.js
 *
 * Reads every PDF in /documents at project root, extracts text with pdf-parse v2,
 * and caches the result in a module-level variable.
 *
 * Parsed once per server instance — never per request.
 * To publish updated or new policies: drop the PDF in /documents and redeploy.
 */

import fs from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";

// Module-level cache — populated on first call, reused on every subsequent call.
let cachedDocumentText = null;

/**
 * Returns the concatenated, formatted text of all PDFs in /documents.
 * Returns a fallback string if the folder is empty so the bot degrades
 * gracefully rather than crashing.
 *
 * @returns {Promise<string>}
 */
export async function getDocumentText() {
  if (cachedDocumentText !== null) {
    return cachedDocumentText;
  }

  const documentsDir = path.join(process.cwd(), "documents");

  let pdfFiles;
  try {
    pdfFiles = fs
      .readdirSync(documentsDir)
      .filter((file) => file.toLowerCase().endsWith(".pdf"));
  } catch {
    // /documents folder missing entirely — degrade gracefully.
    cachedDocumentText =
      "(No documents directory found. Please add the /documents folder with policy PDFs and redeploy.)";
    return cachedDocumentText;
  }

  if (pdfFiles.length === 0) {
    cachedDocumentText =
      "(No policy documents loaded yet. Please add PDF files to the /documents folder and redeploy.)";
    return cachedDocumentText;
  }

  const sections = [];

  for (const filename of pdfFiles) {
    const filePath = path.join(documentsDir, filename);
    let parser;
    try {
      const buffer = fs.readFileSync(filePath);
      // pdf-parse v2: pass the buffer via the `data` option, then call getText().
      parser = new PDFParse({ data: buffer });
      const result = await parser.getText();
      sections.push(`--- ${filename} ---\n${result.text.trim()}`);
    } catch (err) {
      // Log the bad file but don't abort — load whatever we can.
      console.error(`[loadDocuments] Failed to parse ${filename}:`, err.message);
      sections.push(`--- ${filename} ---\n(Failed to parse this document.)`);
    } finally {
      // Always free the parser's memory after use.
      if (parser) {
        await parser.destroy().catch(() => {});
      }
    }
  }

  cachedDocumentText = sections.join("\n\n");
  return cachedDocumentText;
}
