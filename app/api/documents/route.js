/**
 * app/api/documents/route.js
 *
 * GET /api/documents — List all company policy documents with categories and chunk counts
 * DELETE /api/documents?id=... — Delete a company document and its vector chunks
 */

import { NextResponse } from "next/server";
import connectMongoose from "@/lib/mongoose";
import CompanyDocument from "@/models/CompanyDocument";
import PolicyChunk from "@/models/PolicyChunk";
import { triggerBackgroundDriveSync } from "@/lib/autoSync";
import { invalidateDocumentCache } from "@/lib/loadDocuments";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await connectMongoose();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";

    // Trigger non-blocking background check for newly added Google Drive documents
    triggerBackgroundDriveSync(false).catch(() => {});

    const query = { isActive: true };
    if (category && category !== "All") {
      query.category = category;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }

    const documents = await CompanyDocument.find(query)
      .sort({ createdAt: -1 })
      .select("-extractedText")
      .lean();

    return NextResponse.json({ documents });
  } catch (err) {
    console.error("[documents/route] GET error:", err.message);
    return NextResponse.json(
      { error: "Failed to fetch company documents." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Document ID is required." },
        { status: 400 }
      );
    }

    await connectMongoose();

    const doc = await CompanyDocument.findByIdAndDelete(id);
    if (!doc) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    // Delete associated vector chunks
    await PolicyChunk.deleteMany({
      $or: [{ documentId: id }, { driveFileId: doc.driveFileId }, { documentTitle: doc.title }],
    });

    invalidateDocumentCache();

    return NextResponse.json({
      success: true,
      message: "Company document and vector embeddings removed.",
    });
  } catch (err) {
    console.error("[documents/route] DELETE error:", err.message);
    return NextResponse.json(
      { error: "Failed to delete document." },
      { status: 500 }
    );
  }
}
