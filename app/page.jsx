"use client";

/**
 * app/page.jsx
 *
 * UrbanGaon Assist — Main Application Interface (Premium Light Theme).
 *
 * Features:
 * - HR & IT Helpdesk Chat with streaming responses via Gemini 2.5 Flash
 * - Company Policy Knowledge Base Management with Google Drive Ingestion
 * - Real-time auto-scroll, WhatsApp HR escalation, and responsive sidebar
 */

export const dynamic = "force-dynamic";

import { useState, useEffect, useRef, useCallback, memo } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import KnowledgeBasePortal from "./components/KnowledgeBasePortal";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Send,
  Plus,
  LogOut,
  Menu,
  X,
  Bot,
  MessageSquare,
  BookOpen,
  Copy,
  Check,
} from "lucide-react";

// ─── Date grouping helper ──────────────────────────────────────────────────────

function groupByDate(conversations) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const groups = {
    Today: [],
    Yesterday: [],
    "Previous 7 days": [],
    Older: [],
  };

  for (const conv of conversations) {
    const d = new Date(conv.updatedAt || conv.createdAt);
    if (d >= today) {
      groups["Today"].push(conv);
    } else if (d >= yesterday) {
      groups["Yesterday"].push(conv);
    } else if (d >= sevenDaysAgo) {
      groups["Previous 7 days"].push(conv);
    } else {
      groups["Older"].push(conv);
    }
  }

  return Object.entries(groups).filter(([, items]) => items.length > 0);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3">
      <img
        src="/urbangaon-icon.png"
        alt="UrbanGaon"
        className="w-8 h-8 rounded-xl object-cover flex-shrink-0 mt-0.5 shadow-xs"
      />
      <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-sm px-4 py-3 shadow-xs">
        <div className="flex gap-1.5 items-center h-4">
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-slate-400" />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-slate-400" />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-slate-400" />
        </div>
      </div>
    </div>
  );
}

const MessageBubble = memo(function MessageBubble({ role, content, needsHR, userMessage, hrNumber, isStreaming }) {
  const isUser = role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      {isUser ? (
        <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xs font-semibold mt-0.5 shadow-xs shadow-indigo-500/20">
          U
        </div>
      ) : (
        <img
          src="/urbangaon-icon.png"
          alt="UrbanGaon Bot"
          className="flex-shrink-0 w-8 h-8 rounded-xl object-cover mt-0.5 shadow-xs"
        />
      )}

      <div className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"} max-w-[88%] sm:max-w-[82%]`}>
        {/* Bubble */}
        {isUser ? (
          <div className="rounded-2xl px-4 py-2.5 text-sm leading-relaxed bg-indigo-600 text-white rounded-tr-xs shadow-indigo-500/10 font-normal whitespace-pre-wrap">
            {content}
          </div>
        ) : (
          <div className="relative group w-full">
            <div
              className={`rounded-2xl px-5 py-4 text-sm leading-relaxed prose-chat shadow-xs bg-white text-slate-800 border border-slate-200/90 rounded-tl-xs ${
                isStreaming ? "streaming-cursor" : ""
              }`}
            >
              {content ? (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    table: ({ node, ...props }) => (
                      <div className="overflow-x-auto my-3 rounded-xl border border-slate-200/90 shadow-2xs">
                        <table className="min-w-full divide-y divide-slate-200 text-xs text-left" {...props} />
                      </div>
                    ),
                    thead: ({ node, ...props }) => (
                      <thead className="bg-slate-100/80 text-slate-700 font-semibold uppercase tracking-wider text-[11px]" {...props} />
                    ),
                    tbody: ({ node, ...props }) => (
                      <tbody className="divide-y divide-slate-100 bg-white" {...props} />
                    ),
                    tr: ({ node, ...props }) => (
                      <tr className="hover:bg-slate-50/70 transition-colors" {...props} />
                    ),
                    th: ({ node, ...props }) => (
                      <th className="px-3.5 py-2.5 font-bold text-slate-900 border-b border-slate-200" {...props} />
                    ),
                    td: ({ node, ...props }) => (
                      <td className="px-3.5 py-2.5 text-slate-700 align-middle" {...props} />
                    ),
                    h3: ({ node, ...props }) => (
                      <h3 className="text-sm font-bold text-slate-900 mt-3.5 mb-1.5 flex items-center gap-1.5" {...props} />
                    ),
                    h4: ({ node, ...props }) => (
                      <h4 className="text-xs font-bold text-slate-900 mt-2.5 mb-1" {...props} />
                    ),
                    ul: ({ node, ...props }) => (
                      <ul className="list-disc pl-5 my-2 space-y-1.5 text-xs sm:text-sm text-slate-700" {...props} />
                    ),
                    ol: ({ node, ...props }) => (
                      <ol className="list-decimal pl-5 my-2 space-y-1.5 text-xs sm:text-sm text-slate-700" {...props} />
                    ),
                    li: ({ node, ...props }) => (
                      <li className="leading-relaxed" {...props} />
                    ),
                    p: ({ node, ...props }) => (
                      <p className="my-1.5 leading-relaxed text-xs sm:text-sm text-slate-800" {...props} />
                    ),
                    strong: ({ node, ...props }) => (
                      <strong className="font-semibold text-slate-900" {...props} />
                    ),
                    blockquote: ({ node, ...props }) => (
                      <blockquote className="border-l-3 border-indigo-500 bg-indigo-50/40 pl-3.5 py-2 my-2.5 rounded-r-lg text-slate-700 italic text-xs" {...props} />
                    ),
                    code: ({ node, inline, ...props }) => (
                      <code className="bg-slate-100 text-indigo-700 px-1.5 py-0.5 rounded text-xs font-mono border border-slate-200" {...props} />
                    ),
                  }}
                >
                  {content}
                </ReactMarkdown>
              ) : isStreaming ? (
                <span className="text-slate-400 italic text-xs">Analyzing policy knowledge base…</span>
              ) : (
                "…"
              )}
            </div>

            {/* Quick Copy Response on Hover */}
            {!isStreaming && content && (
              <button
                onClick={handleCopy}
                type="button"
                className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-slate-100/90 hover:bg-slate-200 text-slate-500 hover:text-slate-800 opacity-0 group-hover:opacity-100 transition shadow-2xs"
                title={copied ? "Copied to clipboard!" : "Copy response"}
              >
                {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
              </button>
            )}
          </div>
        )}

        {/* WhatsApp escalation button */}
        {!isUser && needsHR && hrNumber && (
          <a
            href={buildWhatsAppLink(hrNumber, userMessage || "")}
            target="_blank"
            rel="noopener noreferrer"
            id="whatsapp-hr-btn"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium text-white transition hover:opacity-95 shadow-sm active:scale-95"
            style={{ backgroundColor: "#25D366" }}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Chat with HR on WhatsApp
          </a>
        )}
      </div>
    </div>
  );
});

function Sidebar({
  conversations,
  activeConvId,
  onSelect,
  onNew,
  user,
  onLogout,
  isOpen,
  onClose,
  activeTab,
  setActiveTab,
}) {
  const grouped = groupByDate(conversations);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200/80 flex flex-col sidebar-transition shadow-sm
        ${isOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        {/* Brand Header */}
        <div className="p-3.5 border-b border-slate-200/80 flex items-center justify-between flex-shrink-0 bg-slate-50/50">
          <img
            src="/urbangaon-logo.png"
            alt="UrbanGaon"
            className="h-7 w-auto object-contain"
          />
          <span className="text-[10px] font-bold tracking-wider bg-blue-50 text-blue-700 border border-blue-200/80 px-2 py-0.5 rounded-full">
            Helpdesk
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="p-3 pb-2 flex flex-col gap-1.5 border-b border-slate-200/80 flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab("helpdesk");
              onClose();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === "helpdesk"
                ? "bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Bot size={16} />
            <span>HR/IT Helpdesk</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("policies");
              onClose();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === "policies"
                ? "bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <BookOpen size={16} />
            <span className="flex-1 text-left">Company Policies</span>
            <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium">
              Drive
            </span>
          </button>
        </div>

        {/* New chat (for Helpdesk) */}
        {activeTab === "helpdesk" && (
          <div className="p-3 flex-shrink-0">
            <button
              id="new-chat-btn"
              onClick={onNew}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-xs font-semibold text-slate-700 transition group shadow-2xs"
            >
              <Plus size={15} className="text-slate-400 group-hover:text-slate-700 transition" />
              New Conversation
            </button>
          </div>
        )}

        {/* Conversation list */}
        <nav className="flex-1 overflow-y-auto thin-scrollbar px-3 pb-2">
          {activeTab === "helpdesk" ? (
            grouped.length === 0 ? (
              <p className="text-center text-xs text-slate-400 mt-10 px-4 leading-relaxed">
                No conversations yet.<br />Start asking questions to build your history.
              </p>
            ) : (
              grouped.map(([label, items]) => (
                <div key={label} className="mb-3">
                  <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {label}
                  </p>
                  {items.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => {
                        onSelect(conv.id);
                        onClose();
                      }}
                      title={conv.title}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium truncate transition mb-1
                        ${
                          activeConvId === conv.id
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-200/80 font-semibold"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                    >
                      {conv.title}
                    </button>
                  ))}
                </div>
              ))
            )
          ) : (
            <div className="p-2 text-xs text-slate-600 leading-relaxed">
              <p className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                Knowledge Base
              </p>
              <p className="text-[12px] text-slate-500 mb-3 leading-relaxed">
                Upload company policy PDFs to Google Drive. Extracted text & vector embeddings empower the Helpdesk Bot to answer employee questions instantly.
              </p>
            </div>
          )}
        </nav>

        {/* User footer */}
        <div className="p-3 border-t border-slate-200/80 flex-shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-xs text-white font-bold flex-shrink-0 shadow-xs">
              {user?.email?.[0]?.toUpperCase() ?? "?"}
            </div>
            <span className="text-xs font-medium text-slate-700 truncate flex-1 min-w-0">
              {user?.email}
            </span>
            <button
              id="logout-btn"
              onClick={onLogout}
              title="Sign out"
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition flex-shrink-0"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>

        {/* Mobile close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 rounded-lg text-slate-400 hover:text-slate-700 lg:hidden"
        >
          <X size={18} />
        </button>
      </aside>
    </>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ChatPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [activeTab, setActiveTab]         = useState("helpdesk");
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId]   = useState(null);
  const [messages, setMessages]           = useState([]);
  const [input, setInput]                 = useState("");
  const [isStreaming, setIsStreaming]     = useState(false);
  const [loadingConv, setLoadingConv]     = useState(false);
  const [sidebarOpen, setSidebarOpen]     = useState(false);

  const bottomRef   = useRef(null);
  const textareaRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const hrNumber    = process.env.NEXT_PUBLIC_HR_WHATSAPP_NUMBER;

  // ── High performance auto-scroll ──────────────────────────────────────────
  const scrollToBottom = useCallback((smooth = false) => {
    if (!scrollContainerRef.current) return;
    if (smooth) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    } else {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, []);

  // ── Auth guard ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  // ── Load conversation list ─────────────────────────────────────────────────
  const fetchConversations = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/conversations", {
        headers: {
          "x-user-id": user.uid,
          "x-user-email": user.email || "",
        },
      });
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch {
      // Non-fatal
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchConversations();
  }, [user, fetchConversations]);

  // ── Load messages for a conversation ──────────────────────────────────────
  const selectConversation = useCallback(
    async (convId) => {
      if (convId === activeConvId) return;
      setActiveConvId(convId);
      setMessages([]);
      setLoadingConv(true);
      try {
        const res = await fetch(`/api/conversations/${convId}`, {
          headers: {
            "x-user-id": user.uid,
            "x-user-email": user.email || "",
          },
        });
        if (res.ok) {
          const data = await res.json();
          setMessages(data.messages || []);
          setTimeout(() => scrollToBottom(false), 50);
        }
      } catch {
        // Silent fallback
      } finally {
        setLoadingConv(false);
      }
    },
    [activeConvId, user, scrollToBottom]
  );

  // ── Start a new conversation ───────────────────────────────────────────────
  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    textareaRef.current?.focus();
  };

  // ── Send message (60fps batch-throttled streaming) ─────────────────────────
  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;

    const historyForAPI = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const convId = activeConvId || crypto.randomUUID();
    if (!activeConvId) setActiveConvId(convId);

    setMessages((prev) => [
      ...prev,
      { role: "user", content: trimmed },
      { role: "assistant", content: "", isStreaming: true },
    ]);
    setInput("");
    setIsStreaming(true);
    setTimeout(() => scrollToBottom(true), 30);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user?.uid || "anonymous",
          "x-user-email": user?.email || "",
        },
        body: JSON.stringify({
          message: trimmed,
          conversationHistory: historyForAPI,
          conversationId: convId,
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        setMessages((prev) => [
          ...prev.slice(0, -1),
          {
            role: "assistant",
            content: err.error || "Something went wrong.",
            needsHR: false,
          },
        ]);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      let renderPending = false;
      let latestDisplayText = "";

      const flushStreamingUI = (text) => {
        latestDisplayText = text;
        if (!renderPending) {
          renderPending = true;
          requestAnimationFrame(() => {
            renderPending = false;
            setMessages((prev) => {
              if (prev.length === 0) return prev;
              const last = prev[prev.length - 1];
              if (last && last.role === "assistant" && last.isStreaming) {
                return [...prev.slice(0, -1), { ...last, content: latestDisplayText }];
              }
              return prev;
            });
            scrollToBottom(false);
          });
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const nullIdx = buffer.indexOf("\x00");
        if (nullIdx !== -1) {
          const textPart = buffer.slice(0, nullIdx);
          const jsonPart = buffer.slice(nullIdx + 1);
          let meta = { needsHR: false, conversationId: convId };
          try {
            meta = JSON.parse(jsonPart);
          } catch {
            /* ignore */
          }

          const cleanText = textPart.replace(/\[NEEDS_HR\]/g, "").trim();
          setMessages((prev) => [
            ...prev.slice(0, -1),
            {
              role: "assistant",
              content: cleanText,
              needsHR: meta.needsHR,
              userMessage: trimmed,
              isStreaming: false,
            },
          ]);

          scrollToBottom(true);
          fetchConversations();
          break;
        } else {
          const displayText = buffer.replace(/\[NEEDS_HR\]/g, "");
          flushStreamingUI(displayText);
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev.slice(0, -1),
        {
          role: "assistant",
          content: "Network error — please check your connection and try again.",
          needsHR: false,
        },
      ]);
    } finally {
      setIsStreaming(false);
      textareaRef.current?.focus();
    }
  };

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  async function handleLogout() {
    await signOut(auth);
    router.replace("/login");
  }

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading UrbanGaon Assist...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex h-screen bg-slate-100 text-slate-900 overflow-hidden font-sans">
      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <Sidebar
        conversations={conversations}
        activeConvId={activeConvId}
        onSelect={selectConversation}
        onNew={startNewChat}
        user={user}
        onLogout={handleLogout}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* ── Main area ─── */}
      <div className="flex flex-col flex-1 min-w-0 lg:pl-64 h-full">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-slate-200/80 bg-white shadow-2xs flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile hamburger */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={18} />
            </button>

            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/urbangaon-icon.png"
                alt="UrbanGaon"
                className="w-8 h-8 rounded-xl object-cover flex-shrink-0 shadow-xs"
              />
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-slate-900 leading-tight">
                  UrbanGaon Assist
                </h1>
                <p className="text-[11px] text-slate-500 font-medium leading-tight">
                  a perfect balance · HR & IT Workplace Platform
                </p>
              </div>
            </div>
          </div>

          {/* Center Tabs for Desktop */}
          <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab("helpdesk")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === "helpdesk"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Bot size={14} />
              HR/IT Helpdesk
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("policies")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === "policies"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BookOpen size={14} />
              Policies & Knowledge Base (Drive)
            </button>
          </div>

          {/* WhatsApp HR button */}
          {hrNumber && (
            <a
              id="header-whatsapp-btn"
              href={buildWhatsAppLink(hrNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white transition hover:opacity-95 shadow-xs active:scale-95 flex-shrink-0"
              style={{ backgroundColor: "#25D366" }}
              title="Contact HR on WhatsApp"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              <span className="hidden sm:inline">Contact HR</span>
            </a>
          )}
        </header>

        {activeTab === "policies" ? (
          <KnowledgeBasePortal user={user} />
        ) : (
          <>
            {/* Messages */}
            <main
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto thin-scrollbar px-4 sm:px-6 py-6 bg-slate-100/70"
            >
              <div className="max-w-2xl mx-auto flex flex-col gap-5">
                {/* Loading past conversation */}
                {loadingConv && (
                  <div className="flex justify-center py-8">
                    <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}

                {/* Empty state */}
                {!loadingConv && messages.length === 0 && (
                  <div className="flex flex-col items-center justify-center min-h-[50vh] text-center gap-4">
                    <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-md flex items-center justify-center">
                      <img
                        src="/urbangaon-logo.png"
                        alt="UrbanGaon"
                        className="h-12 w-auto object-contain"
                      />
                    </div>
                    <div>
                      <p className="text-base font-bold text-slate-800">
                        Hi, I&apos;m UrbanGaon Assist 👋
                      </p>
                      <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed font-medium">
                        Ask me anything about company policies, presales, and IT guidelines.
                        For personal exceptions, I&apos;ll connect you with HR.
                      </p>
                    </div>
                    {/* Suggested prompts */}
                    <div className="flex flex-wrap justify-center gap-2 mt-2 max-w-lg">
                      {[
                        "What are the key stages of the Presales workflow?",
                        "Explain the Employee Referral bonus structure and criteria",
                        "What is the company leave entitlement and encashment policy?",
                      ].map((q) => (
                        <button
                          key={q}
                          onClick={() => {
                            setInput(q);
                            textareaRef.current?.focus();
                          }}
                          className="text-xs px-3.5 py-1.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 hover:border-indigo-400 hover:text-indigo-600 text-slate-700 transition shadow-2xs font-medium"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Message bubbles */}
                {!loadingConv &&
                  messages.map((msg, idx) => (
                    <MessageBubble
                      key={idx}
                      role={msg.role}
                      content={msg.content}
                      needsHR={msg.needsHR}
                      userMessage={msg.userMessage}
                      hrNumber={hrNumber}
                      isStreaming={msg.isStreaming}
                    />
                  ))}

                {/* Scroll anchor */}
                <div ref={bottomRef} />
              </div>
            </main>

            {/* Input */}
            <footer className="flex-shrink-0 bg-white border-t border-slate-200/80 px-4 sm:px-6 py-4 shadow-2xs">
              <div className="max-w-2xl mx-auto">
                <div className="flex items-end gap-3 bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 focus-within:bg-white focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-500/20 transition">
                  <textarea
                    ref={textareaRef}
                    id="message-input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isStreaming}
                    rows={1}
                    placeholder="Ask about company policies, SOPs, presales…"
                    className="flex-1 bg-transparent resize-none text-sm text-slate-900 placeholder-slate-400 focus:outline-none disabled:opacity-50 max-h-36 overflow-y-auto no-scrollbar"
                    style={{ minHeight: "24px" }}
                  />
                  <button
                    id="send-btn"
                    onClick={sendMessage}
                    disabled={isStreaming || !input.trim()}
                    className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white transition shadow-xs"
                    aria-label="Send"
                  >
                    <Send size={15} />
                  </button>
                </div>
                <p className="text-center text-[11px] text-slate-400 mt-2 font-medium">
                  <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-600 font-mono text-[10px]">
                    Enter
                  </kbd>{" "}
                  to send ·{" "}
                  <kbd className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-600 font-mono text-[10px]">
                    Shift+Enter
                  </kbd>{" "}
                  for new line
                </p>
              </div>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
