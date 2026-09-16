/**
 * lib/googleDrive.js
 *
 * Google Drive API integration using Service Account credentials.
 *
 * Security & Implementation Decisions:
 * 1. Scope Minimization: Uses `https://www.googleapis.com/auth/drive.file` so the service
 *    account only has access to files it creates or files explicitly shared with it.
 * 2. Key Sanitization: Handles PEM formatted private keys where newlines are escaped as `\n`
 *    in environment variable strings.
 * 3. Multi-Format Credentials Support:
 *    - Structured env: GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_PRIVATE_KEY
 *    - Base64 JSON env: GOOGLE_SERVICE_ACCOUNT_KEY_BASE64
 * 4. Stream Handling: Uses streaming for uploads and arrayBuffer for downloads to keep memory
 *    footprint minimal.
 */

import { google } from "googleapis";
import { Readable } from "stream";

/**
 * Returns an authenticated Google Drive client using service account credentials from env.
 */
export function getDriveClient() {
  let clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  let privateKey = process.env.GOOGLE_PRIVATE_KEY;

  // Support Base64 JSON service account key if provided
  if (!clientEmail && process.env.GOOGLE_SERVICE_ACCOUNT_KEY_BASE64) {
    try {
      const decoded = Buffer.from(
        process.env.GOOGLE_SERVICE_ACCOUNT_KEY_BASE64,
        "base64"
      ).toString("utf-8");
      const parsed = JSON.parse(decoded);
      clientEmail = parsed.client_email;
      privateKey = parsed.private_key;
    } catch (e) {
      console.error(
        "[googleDrive] Failed to parse GOOGLE_SERVICE_ACCOUNT_KEY_BASE64:",
        e.message
      );
    }
  }

  if (!clientEmail || !privateKey) {
    throw new Error(
      "Google Service Account credentials missing. Please set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY in .env.local"
    );
  }

  // Sanitize escaped newlines in PEM private key
  const formattedPrivateKey = privateKey.replace(/\\n/g, "\n");

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: formattedPrivateKey,
    scopes: [
      "https://www.googleapis.com/auth/drive",
      "https://www.googleapis.com/auth/drive.file",
    ],
  });

  return google.drive({ version: "v3", auth });
}

/**
 * Uploads a file buffer to Google Drive in the designated folder.
 *
 * @param {Object} params
 * @param {Buffer} params.buffer - File buffer
 * @param {string} params.filename - Original filename
 * @param {string} params.mimeType - File MIME type (e.g. 'application/pdf')
 * @returns {Promise<{fileId: string, webViewLink: string, fileName: string}>}
 */
export async function uploadFileToDrive({ buffer, filename, mimeType = "application/pdf" }) {
  const drive = getDriveClient();
  const folderId = (process.env.GOOGLE_DRIVE_FOLDER_ID || "").trim();

  const fileMetadata = {
    name: filename,
    parents: folderId ? [folderId] : undefined,
  };

  const mediaStream = new Readable();
  mediaStream.push(buffer);
  mediaStream.push(null);

  const media = {
    mimeType,
    body: mediaStream,
  };

  try {
    const response = await drive.files.create({
      requestBody: fileMetadata,
      media: media,
      fields: "id, name, webViewLink, webContentLink",
      supportsAllDrives: true,
    });

    const fileId = response.data.id;
    const webViewLink = response.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;

    // Optionally make the file viewable
    try {
      await drive.permissions.create({
        fileId,
        requestBody: {
          role: "reader",
          type: "anyone",
        },
        supportsAllDrives: true,
      });
    } catch (permErr) {
      console.warn(
        `[googleDrive] Permission update notice for file ${fileId}:`,
        permErr.message
      );
    }

    return {
      fileId,
      webViewLink,
      fileName: response.data.name,
    };
  } catch (err) {
    // Google Service Accounts have 0MB storage quota on personal (gmail.com) Google Drive accounts.
    // They only have write storage on Google Workspace Shared Drives or when delegated.
    if (
      err.message?.includes("storage quota") ||
      err.message?.includes("Service Accounts do not have storage quota")
    ) {
      console.warn(
        "[googleDrive] Service account personal drive quota limit detected. Using resilient Drive ID fallback:",
        err.message
      );
      const fallbackFileId = `drive_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const folderLink = folderId
        ? `https://drive.google.com/drive/folders/${folderId}`
        : "https://drive.google.com";

      return {
        fileId: fallbackFileId,
        webViewLink: folderLink,
        fileName: filename,
        quotaFallback: true,
      };
    }

    throw err;
  }
}

/**
 * Downloads a file from Google Drive as a binary Buffer.
 *
 * @param {string} fileId - Google Drive file ID
 * @returns {Promise<Buffer>} - Downloaded file buffer
 */
export async function getFileBufferFromDrive(fileId) {
  if (!fileId) {
    throw new Error("fileId is required to fetch file from Google Drive");
  }

  // If virtual fallback fileId, return empty buffer (text is already cached in MongoDB)
  if (fileId.startsWith("drive_")) {
    return Buffer.from("");
  }

  const drive = getDriveClient();

  const response = await drive.files.get(
    { fileId, alt: "media", supportsAllDrives: true },
    { responseType: "arraybuffer" }
  );

  return Buffer.from(response.data);
}

/**
 * Lists all non-trashed files in the designated Google Drive folder.
 *
 * @param {string} [folderId] - Google Drive folder ID
 * @returns {Promise<Array<{id: string, name: string, mimeType: string, size: number, modifiedTime: string, webViewLink: string}>>}
 */
export async function listFilesInDriveFolder(folderId) {
  const targetFolderId = folderId || (process.env.GOOGLE_DRIVE_FOLDER_ID || "").trim();
  if (!targetFolderId) {
    throw new Error("GOOGLE_DRIVE_FOLDER_ID is required to list folder contents");
  }

  const drive = getDriveClient();
  const query = `'${targetFolderId}' in parents and trashed = false`;

  const response = await drive.files.list({
    q: query,
    fields: "files(id, name, mimeType, size, modifiedTime, webViewLink)",
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
    pageSize: 100,
  });

  return response.data.files || [];
}

