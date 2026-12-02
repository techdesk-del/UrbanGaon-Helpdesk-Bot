"use client";

/**
 * app/components/KnowledgeBasePortal.jsx
 *
 * UrbanGaon Company Knowledge Base & Policy Management Portal (Light Theme).
 *
 * Capabilities:
 * - Uploads company policy PDFs directly to Google Drive (Service Account) + MongoDB (Mongoose)
 * - Automatic PDF text extraction (pdf-parse) and Gemini text-embedding-004 vector indexing
 * - Lists active company policies, categories, and direct Google Drive file links
 */

import { useState, useEffect, useRef, useCallback } from "react";
import {
  UploadCloud,
  FileText,
  Search,
  ExternalLink,
  Trash2,
  Loader2,
  CheckCircle2,
  Database,
  BookOpen,
  Filter,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

const CATEGORIES = [
  "All",
  "HR Policy",
  "IT Guidelines",
  "Leave & Attendance",
  "Benefits & Referral",
  "Operations",
  "General",
];

export default function KnowledgeBasePortal({ user }) {
  const [documents, setDocuments]               = useState([]);
  const [loading, setLoading]                   = useState(false);
  const [searchQuery, setSearchQuery]           = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Upload modal state
  const [showUploadModal, setShowUploadModal]   = useState(false);
  const [uploadTitle, setUploadTitle]           = useState("");
  const [uploadCategory, setUploadCategory]     = useState("HR Policy");
  const [uploadDescription, setUploadDescription] = useState("");
  const [selectedFile, setSelectedFile]         = useState(null);
  const [isUploading, setIsUploading]           = useState(false);
  const [uploadError, setUploadError]           = useState("");
  const [uploadSuccess, setUploadSuccess]       = useState(false);

  const [isSyncingDrive, setIsSyncingDrive]     = useState(false);
  const [syncBanner, setSyncBanner]             = useState(null);

  const fileInputRef = useRef(null);

  // Sync all documents from Google Drive Folder into MongoDB
  async function handleSyncDrive(force = false) {
    setIsSyncingDrive(true);
    setSyncBanner(null);
    try {
      const res = await fetch(`/api/documents/sync${force ? "?force=true" : ""}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to sync Google Drive folder.");
      }
      setSyncBanner({
        type: "success",
        message: data.message || `Synced ${data.syncedCount} documents from Google Drive!`,
      });
      await fetchDocuments();
      setTimeout(() => setSyncBanner(null), 5000);
    } catch (err) {
      setSyncBanner({
        type: "error",
        message: err.message || "Drive sync failed.",
      });
    } finally {
      setIsSyncingDrive(false);
    }
  }

  // Fetch documents list
  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const url = `/api/documents?search=${encodeURIComponent(
        searchQuery
      )}&category=${encodeURIComponent(selectedCategory)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error("Failed to load documents:", err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDocuments();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchDocuments]);

  // Handle Policy PDF Upload
  async function handleUpload(e) {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Please select a PDF policy document.");
      return;
    }

    setIsUploading(true);
    setUploadError("");
    setUploadSuccess(false);

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("title", uploadTitle.trim());
    formData.append("category", uploadCategory);
    formData.append("description", uploadDescription.trim());

    try {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        headers: {
          "x-user-id": user?.uid || "anonymous",
          "x-user-email": user?.email || "",
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to upload document.");
      }

      setUploadSuccess(true);
      setTimeout(() => {
        setShowUploadModal(false);
        setUploadSuccess(false);
        setUploadTitle("");
        setUploadDescription("");
        setSelectedFile(null);
        fetchDocuments();
      }, 1400);
    } catch (err) {
      setUploadError(err.message || "Failed to upload to Google Drive & index.");
    } finally {
      setIsUploading(false);
    }
  }

  // Handle Document Deletion
  async function handleDeleteDocument(docId) {
    if (!confirm("Are you sure you want to remove this company document from the index?")) {
      return;
    }
    try {
      const res = await fetch(`/api/documents?id=${docId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchDocuments();
      }
    } catch (err) {
      console.error("Failed to delete document:", err);
    }
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-50/70 overflow-hidden font-sans">
      {/* Workspace Action Bar */}
      <div className="bg-white border-b border-slate-200/80 px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0 shadow-2xs">
            <BookOpen size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Company Policy Knowledge Base
              </h2>
              <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 px-2 py-0.5 rounded-full">
                {documents.length} Indexed
              </span>
              <span className="hidden sm:inline-flex text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                Drive + RAG
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Synchronized with Google Drive and vectorized into MongoDB Atlas for instant AI helpdesk answers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSyncDrive(false)}
            disabled={isSyncingDrive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs active:scale-95 transition disabled:opacity-50"
            title="Scan Google Drive folder for new or updated policy PDFs and vectorize them"
          >
            <RefreshCw
              size={13}
              className={isSyncingDrive ? "animate-spin text-indigo-600" : "text-slate-500"}
            />
            <span>{isSyncingDrive ? "Syncing Drive..." : "Sync from Drive"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setUploadError("");
              setUploadSuccess(false);
              setShowUploadModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs shadow-indigo-500/20 active:scale-95 transition"
          >
            <UploadCloud size={15} />
            Upload Policy PDF
          </button>
        </div>
      </div>

      {/* Sync Status Banner */}
      {syncBanner && (
        <div
          className={`px-6 py-2.5 text-xs font-medium border-b flex items-center justify-between transition-all ${
            syncBanner.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <div className="flex items-center gap-2">
            {syncBanner.type === "success" ? (
              <CheckCircle2 size={15} className="text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle size={15} className="text-rose-600 flex-shrink-0" />
            )}
            <span>{syncBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncBanner(null)}
            className="text-slate-400 hover:text-slate-600 text-xs px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white/80 backdrop-blur-xs border-b border-slate-200/80 px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3 shadow-2xs">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto thin-scrollbar w-full md:w-auto pb-1 md:pb-0">
          <Filter size={13} className="text-slate-400 mr-1 flex-shrink-0" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 border border-slate-200 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64 flex-shrink-0">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Search policies or guidelines..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition"
          />
        </div>
      </div>

      {/* Document Grid */}
      <div className="flex-1 overflow-y-auto thin-scrollbar p-6">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <Loader2 size={24} className="animate-spin text-indigo-600" />
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center max-w-sm mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-3 shadow-xs">
              <FileText size={24} />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              No company documents found
            </h4>
            <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
              Upload your company&apos;s HR, IT, and referral policy PDFs to empower
              the Helpdesk Bot with instant vector answers.
            </p>
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="mt-4 px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-xs font-semibold hover:bg-indigo-100 transition shadow-2xs"
            >
              Upload Policy Document
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <div
                key={doc._id || doc.id}
                className="bg-white border border-slate-200/90 hover:border-indigo-400 hover:shadow-md rounded-2xl p-5 flex flex-col justify-between transition group shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                      {doc.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteDocument(doc._id || doc.id)}
                      title="Delete document"
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mb-1.5 line-clamp-2">
                    {doc.title}
                  </h3>
                  {doc.description && (
                    <p className="text-xs text-slate-500 mb-3 line-clamp-2 font-medium">
                      {doc.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span className="flex items-center gap-1.5">
                    <Database size={13} className="text-indigo-600" />
                    {doc.chunkCount || 0} vector chunks
                  </span>

                  {doc.driveWebViewLink && (
                    <a
                      href={doc.driveWebViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 font-semibold transition"
                    >
                      Open in Drive <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2">
              <UploadCloud size={18} className="text-indigo-600" />
              Upload Company Policy PDF
            </h3>
            <p className="text-xs text-slate-500 mb-4 font-medium">
              Stored in Google Drive & chunked with Gemini embeddings for Helpdesk RAG.
            </p>

            {uploadSuccess ? (
              <div className="py-8 text-center flex flex-col items-center">
                <CheckCircle2 size={40} className="text-emerald-500 mb-2" />
                <p className="text-sm font-bold text-slate-800">
                  Policy Document Indexed!
                </p>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  Google Drive fileId saved and vector embeddings generated for UrbanGaon Assist.
                </p>
              </div>
            ) : (
              <form onSubmit={handleUpload} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Document Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Employee Referral Policy 2026"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition"
                  >
                    <option value="HR Policy">HR Policy</option>
                    <option value="IT Guidelines">IT Guidelines</option>
                    <option value="Leave & Attendance">Leave & Attendance</option>
                    <option value="Benefits & Referral">Benefits & Referral</option>
                    <option value="Operations">Operations</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description / Key Topics (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={uploadDescription}
                    onChange={(e) => setUploadDescription(e.target.value)}
                    placeholder="e.g. Eligibility, reward tiers, and payout terms for referrals"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Policy PDF Document * (Max 15MB)
                  </label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="application/pdf,.pdf"
                    required
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer bg-slate-50 border border-slate-300 rounded-xl p-1"
                  />
                </div>

                {uploadError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5 font-medium leading-relaxed">
                    {uploadError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    disabled={isUploading}
                    className="px-3.5 py-2 text-xs rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white inline-flex items-center gap-1.5 transition shadow-xs"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        Uploading to Drive & Indexing…
                      </>
                    ) : (
                      <>
                        <UploadCloud size={13} />
                        Upload & Index
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
