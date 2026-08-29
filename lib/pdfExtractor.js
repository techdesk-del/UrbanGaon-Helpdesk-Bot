/**
 * lib/pdfExtractor.js
 *
 * Extracts text from PDF Buffers using `pdf-parse`.
 *
 * Reliability & Resource Management:
 * - Safely handles both default export and named export patterns of `pdf-parse`.
 * - Ensures any active worker/parser instances are destroyed to prevent memory leaks in serverless runtimes.
 */

export async function extractTextFromPdfBuffer(pdfBuffer) {
  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error("Invalid PDF buffer provided for extraction.");
  }

  let parser = null;
  try {
    const pdfParseModule = await import("pdf-parse");
    // Handle pdf-parse v2+ class vs legacy function exports
    if (pdfParseModule.PDFParse) {
      parser = new pdfParseModule.PDFParse({ data: pdfBuffer });
      const result = await parser.getText();
      return (result.text || "").trim();
    } else if (typeof pdfParseModule.default === "function") {
      const data = await pdfParseModule.default(pdfBuffer);
      return (data.text || "").trim();
    } else if (typeof pdfParseModule === "function") {
      const data = await pdfParseModule(pdfBuffer);
      return (data.text || "").trim();
    } else {
      throw new Error("Unsupported pdf-parse module export format.");
    }
  } catch (err) {
    console.error("[pdfExtractor] Extraction failed:", err.message);
    throw new Error(`Failed to extract text from PDF: ${err.message}`);
  } finally {
    if (parser && typeof parser.destroy === "function") {
      await parser.destroy().catch(() => {});
    }
  }
}
