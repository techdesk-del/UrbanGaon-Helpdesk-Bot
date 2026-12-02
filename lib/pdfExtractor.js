/**
 * lib/pdfExtractor.js
 *
 * Extracts text from PDF Buffers using `pdf-parse`.
 *
 * Reliability & Resource Management:
 * - Safely handles both default export and named export patterns of `pdf-parse`.
 * - Ensures any active worker/parser instances are destroyed to prevent memory leaks in serverless runtimes.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * Counts genuine alphanumeric characters to detect scanned/empty text extraction.
 */
function getMeaningfulCharCount(text) {
  if (!text) return 0;
  // Remove page delimiters like "-- 1 of 11 --" and non-word characters
  const stripped = text.replace(/--\s*\d+\s*of\s*\d+\s*--/gi, "").replace(/[^a-zA-Z0-9]/g, "");
  return stripped.length;
}

/**
 * Uses Gemini Multimodal Vision to extract complete structured text from scanned/image-based PDF.
 */
async function extractTextViaGeminiOCR(pdfBuffer) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined for PDF OCR extraction fallback.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 8192,
    },
  });

  const prompt = `Extract all text, sections, tables, lists, and numbers from this PDF document with 100% precision. 
Format headings cleanly with markdown headers (#, ##, ###) and tables with markdown tables (| Column 1 | Column 2 |). 
Do not omit any sections, policies, numbers, or rules. Provide the complete text faithfully.`;

  const base64Data = pdfBuffer.toString("base64");
  const part = {
    inlineData: {
      data: base64Data,
      mimeType: "application/pdf",
    },
  };

  const response = await model.generateContent([prompt, part]);
  const text = response?.response?.text();
  return (text || "").trim();
}

export async function extractTextFromPdfBuffer(pdfBuffer) {
  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error("Invalid PDF buffer provided for extraction.");
  }

  let text = "";
  let parser = null;

  try {
    const pdfParseModule = await import("pdf-parse");
    if (pdfParseModule.PDFParse) {
      parser = new pdfParseModule.PDFParse({ data: pdfBuffer });
      const result = await parser.getText();
      text = (result.text || "").trim();
    } else if (typeof pdfParseModule.default === "function") {
      const data = await pdfParseModule.default(pdfBuffer);
      text = (data.text || "").trim();
    } else if (typeof pdfParseModule === "function") {
      const data = await pdfParseModule(pdfBuffer);
      text = (data.text || "").trim();
    }
  } catch (err) {
    console.warn("[pdfExtractor] pdf-parse warning:", err.message);
  } finally {
    if (parser && typeof parser.destroy === "function") {
      await parser.destroy().catch(() => {});
    }
  }

  // If pdf-parse returned substantive text (> 100 alphanumeric characters), return it
  if (getMeaningfulCharCount(text) > 100) {
    return text;
  }

  // Fallback: Document is scanned, signed, or image-based — use Gemini Multimodal OCR
  console.log("[pdfExtractor] Sparse text detected. Initiating Gemini Multimodal OCR fallback...");
  try {
    const ocrText = await extractTextViaGeminiOCR(pdfBuffer);
    if (ocrText && ocrText.length > 50) {
      console.log(`[pdfExtractor] Gemini OCR successfully extracted ${ocrText.length} characters.`);
      return ocrText;
    }
  } catch (ocrErr) {
    console.error("[pdfExtractor] Gemini OCR fallback error:", ocrErr.message);
  }

  return text || "(No readable text could be extracted from this PDF document.)";
}

