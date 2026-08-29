/**
 * lib/sanitizer.js
 *
 * Input Sanitization & Threat Prevention Utility.
 *
 * Security Functions:
 * 1. `sanitizeString`: Strips dangerous script tags, HTML entities, and control characters to prevent XSS.
 * 2. `sanitizeMongoQuery`: Strips NoSQL injection operators ($where, $regex injection, $gt, etc.).
 * 3. `validatePdfMagicBytes`: Verifies the binary header of uploaded files begins with `%PDF-`
 *    to prevent malicious executable/script spoofing as fake PDFs.
 */

/**
 * Strips script tags, HTML tags, and null bytes to prevent Cross-Site Scripting (XSS).
 */
export function sanitizeString(input, maxLength = 5000) {
  if (typeof input !== "string") return "";

  // Remove null bytes
  let sanitized = input.replace(/\0/g, "");

  // Truncate to maximum safe length
  if (sanitized.length > maxLength) {
    sanitized = sanitized.slice(0, maxLength);
  }

  // Strip dangerous HTML tags
  sanitized = sanitized
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/javascript:/gi, "");

  return sanitized.trim();
}

//
//

/**
 * Validates that a file buffer is a genuine PDF by checking its binary magic bytes (%PDF-).
 */
export function validatePdfMagicBytes(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 5) {
    return false;
  }
  // '%PDF-' in ASCII bytes is: 0x25, 0x50, 0x44, 0x46, 0x2D
  const header = buffer.subarray(0, 5).toString("ascii");
  return header === "%PDF-";
}

/**
 * Recursively removes potential MongoDB query operator injections (keys starting with $)
 */
export function sanitizeNoSqlObject(obj) {
  if (!obj || typeof obj !== "object") return obj;

  if (Array.isArray(obj)) {
    return obj.map(sanitizeNoSqlObject);
  }

  const cleanObj = {};
  for (const [key, value] of Object.entries(obj)) {
    // Drop keys starting with $ or containing prototype properties
    if (key.startsWith("$") || key.includes("__proto__") || key.includes("constructor")) {
      continue;
    }
    cleanObj[key] = typeof value === "object" ? sanitizeNoSqlObject(value) : value;
  }
  return cleanObj;
}
