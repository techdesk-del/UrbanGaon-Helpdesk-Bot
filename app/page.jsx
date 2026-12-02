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
import {
  VOICE_LANGUAGES,
  getSupportedAudioMimeType,
  speakText,
} from "@/lib/voiceUtils";
import KnowledgeBasePortal from "./components/KnowledgeBasePortal";
import VoiceModeOverlay from "./components/VoiceModeOverlay";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Send,
  Plus,
  LogOut,
  Menu,
  X,
  Bot,
  BookOpen,
  Copy,
  Check,
  Mic,
  Square,
  Volume2,
  AudioLines,
  Loader2,
  Languages,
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

const MessageBubble = memo(function MessageBubble({
  role,
  content,
  needsHR,
  userMessage,
  hrNumber,
  isStreaming,
  isSpeaking,
  onToggleSpeak,
}) {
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

            {/* Quick Copy & Read Aloud Controls */}
            {!isStreaming && content && (
              <div
                className={`absolute top-2.5 right-2.5 flex items-center gap-1 transition ${
                  isSpeaking ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                }`}
              >
                <button
                  onClick={() => onToggleSpeak?.(content)}
                  type="button"
                  className={`p-1.5 rounded-lg transition shadow-2xs ${
                    isSpeaking
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "bg-slate-100/90 hover:bg-slate-200 text-slate-500 hover:text-slate-800"
                  }`}
                  title={isSpeaking ? "Stop reading aloud" : "Read response aloud"}
                  aria-label={isSpeaking ? "Stop reading aloud" : "Read response aloud"}
                >
                  {isSpeaking ? <Square size={12} fill="currentColor" /> : <Volume2 size={13} />}
                </button>
                <button
                  onClick={handleCopy}
                  type="button"
                  className="p-1.5 rounded-lg bg-slate-100/90 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition shadow-2xs"
                  title={copied ? "Copied to clipboard!" : "Copy response"}
                  aria-label={copied ? "Copied to clipboard" : "Copy response"}
                >
                  {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                </button>
              </div>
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

  // Voice & Multilingual state
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);
  const [voiceLang, setVoiceLang]         = useState("auto");
  const [isDictating, setIsDictating]     = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceError, setVoiceError]       = useState("");
  const [speakingMsgIdx, setSpeakingMsgIdx] = useState(null);

  const bottomRef   = useRef(null);
  const textareaRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const messagesRef = useRef(messages);
  const activeConvIdRef = useRef(activeConvId);
  const dictateRecorderRef = useRef(null);
  const dictateStreamRef = useRef(null);
  const cancelMsgSpeechRef = useRef(null);
  const hrNumber    = process.env.NEXT_PUBLIC_HR_WHATSAPP_NUMBER;

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    activeConvIdRef.current = activeConvId;
  }, [activeConvId]);

  const stopMessageSpeech = useCallback(() => {
    if (cancelMsgSpeechRef.current) {
      cancelMsgSpeechRef.current();
      cancelMsgSpeechRef.current = null;
    }
    setSpeakingMsgIdx(null);
  }, []);

  const stopInlineDictation = useCallback(() => {
    const rec = dictateRecorderRef.current;
    dictateRecorderRef.current = null;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (dictateStreamRef.current) {
      dictateStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track errors
        }
      });
      dictateStreamRef.current = null;
    }
    setIsDictating(false);
  }, []);

  useEffect(() => {
    return () => {
      stopInlineDictation();
      stopMessageSpeech();
    };
  }, [stopInlineDictation, stopMessageSpeech]);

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
    stopMessageSpeech();
    setActiveConvId(null);
    activeConvIdRef.current = null;
    setMessages([]);
    textareaRef.current?.focus();
  };

  // ── Toggle per-message Read Aloud (TTS) ────────────────────────────────────
  const handleToggleSpeak = useCallback(
    (idx, text) => {
      if (speakingMsgIdx === idx) {
        stopMessageSpeech();
        return;
      }
      stopMessageSpeech();
      setSpeakingMsgIdx(idx);
      cancelMsgSpeechRef.current = speakText({
        text,
        preferredLang: voiceLang,
        onEnd: () => {
          cancelMsgSpeechRef.current = null;
          setSpeakingMsgIdx(null);
        },
        onError: () => {
          cancelMsgSpeechRef.current = null;
          setSpeakingMsgIdx(null);
        },
      });
    },
    [speakingMsgIdx, stopMessageSpeech, voiceLang]
  );

  // ── Shared streaming chat sender (used by both text & Voice Mode) ──────────
  const submitChatMessage = useCallback(
    async (
      rawText,
      { voiceMode = false, preferredLanguage = "auto", onStreamToken } = {}
    ) => {
      const trimmed = (rawText || "").trim();
      if (!trimmed || isStreaming) {
        return { error: "Message is empty or already streaming." };
      }

      stopMessageSpeech();

      const historyForAPI = messagesRef.current.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const convId = activeConvIdRef.current || crypto.randomUUID();
      if (!activeConvIdRef.current) {
        activeConvIdRef.current = convId;
        setActiveConvId(convId);
      }

      setMessages((prev) => [
        ...prev,
        { role: "user", content: trimmed },
        { role: "assistant", content: "", isStreaming: true },
      ]);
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
            voiceMode,
            preferredLanguage,
          }),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          const errorMsg = err.error || "Something went wrong.";
          setMessages((prev) => [
            ...prev.slice(0, -1),
            {
              role: "assistant",
              content: errorMsg,
              needsHR: false,
            },
          ]);
          return { error: errorMsg };
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        let renderPending = false;
        let latestDisplayText = "";

        const flushStreamingUI = (text) => {
          latestDisplayText = text;
          onStreamToken?.(text);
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

        let finalResult = { replyText: "", needsHR: false };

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
            finalResult = { replyText: cleanText, needsHR: Boolean(meta.needsHR) };
            break;
          } else {
            const displayText = buffer.replace(/\[NEEDS_HR\]/g, "");
            flushStreamingUI(displayText);
          }
        }

        return finalResult;
      } catch {
        const netErr = "Network error — please check your connection and try again.";
        setMessages((prev) => [
          ...prev.slice(0, -1),
          {
            role: "assistant",
            content: netErr,
            needsHR: false,
          },
        ]);
        return { error: netErr };
      } finally {
        setIsStreaming(false);
        if (!voiceMode) {
          textareaRef.current?.focus();
        }
      }
    },
    [isStreaming, user, scrollToBottom, fetchConversations, stopMessageSpeech]
  );

  // ── Inline voice dictation into chat input ─────────────────────────────────
  const toggleInlineDictation = async () => {
    setVoiceError("");
    if (isDictating) {
      const rec = dictateRecorderRef.current;
      if (rec && rec.state !== "inactive") {
        rec.stop();
      }
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setVoiceError("Microphone recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      dictateStreamRef.current = stream;

      const mimeType = getSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      const audioChunks = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };

      recorder.onstop = async () => {
        const blobType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(audioChunks, { type: blobType });
        stopInlineDictation();

        if (blob.size < 200) {
          setVoiceError("No speech detected. Please try again.");
          return;
        }

        setIsTranscribing(true);
        try {
          const formData = new FormData();
          formData.append("audio", blob, "dictation.webm");
          formData.append("languageHint", voiceLang);

          const res = await fetch("/api/voice/transcribe", {
            method: "POST",
            body: formData,
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.error || "Voice transcription failed.");
          }
          if (data.transcript) {
            setInput((prev) => (prev ? `${prev.trim()} ${data.transcript}` : data.transcript));
            textareaRef.current?.focus();
          } else {
            setVoiceError("Didn't catch any speech. Tap mic and try again.");
          }
        } catch (err) {
          setVoiceError(err.message || "Could not transcribe audio.");
        } finally {
          setIsTranscribing(false);
        }
      };

      dictateRecorderRef.current = recorder;
      recorder.start(250);
      setIsDictating(true);
    } catch (err) {
      stopInlineDictation();
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        setVoiceError("Microphone permission denied. Allow mic access in browser settings.");
      } else {
        setVoiceError("Could not access microphone.");
      }
    }
  };

  // ── Send text message ──────────────────────────────────────────────────────
  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    setVoiceError("");
    await submitChatMessage(trimmed, {
      voiceMode: false,
      preferredLanguage: voiceLang,
    });
  };

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  async function handleLogout() {
    stopInlineDictation();
    stopMessageSpeech();
    setVoiceModeOpen(false);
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

          {/* Right actions: Voice Mode + WhatsApp HR */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {activeTab === "helpdesk" && (
              <button
                id="header-voice-mode-btn"
                type="button"
                onClick={() => {
                  stopInlineDictation();
                  stopMessageSpeech();
                  setVoiceModeOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs active:scale-95"
                title="Open conversational Voice Mode (Hindi, English & any language)"
              >
                <AudioLines size={14} />
                <span className="hidden sm:inline">Voice Mode</span>
              </button>
            )}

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
          </div>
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
                        "कंपनी की छुट्टी (Leave) और रेफरल बोनस नीति क्या है?",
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
                      isSpeaking={speakingMsgIdx === idx}
                      onToggleSpeak={(txt) => handleToggleSpeak(idx, txt)}
                    />
                  ))}

                {/* Scroll anchor */}
                <div ref={bottomRef} />
              </div>
            </main>

            {/* Input */}
            <footer className="flex-shrink-0 bg-white border-t border-slate-200/80 px-4 sm:px-6 py-4 shadow-2xs">
              <div className="max-w-2xl mx-auto">
                {voiceError && (
                  <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5 mb-2 font-medium">
                    {voiceError}
                  </p>
                )}

                <div className="flex items-end gap-2 bg-slate-50 border border-slate-300 rounded-2xl px-3.5 py-2.5 focus-within:bg-white focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-500/20 transition">
                  <textarea
                    ref={textareaRef}
                    id="message-input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isStreaming || isTranscribing}
                    rows={1}
                    placeholder={
                      isDictating
                        ? "Listening… click mic to finish"
                        : isTranscribing
                        ? "Transcribing voice…"
                        : "Ask in English, हिन्दी, or any language…"
                    }
                    className="flex-1 bg-transparent resize-none text-sm text-slate-900 placeholder-slate-400 focus:outline-none disabled:opacity-50 max-h-36 overflow-y-auto no-scrollbar py-1"
                    style={{ minHeight: "24px" }}
                  />

                  {/* Inline Voice Dictation Button */}
                  <button
                    id="dictate-btn"
                    type="button"
                    onClick={toggleInlineDictation}
                    disabled={isStreaming || isTranscribing}
                    className={`flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-xl transition shadow-2xs ${
                      isDictating
                        ? "bg-rose-500 hover:bg-rose-600 text-white animate-pulse"
                        : "bg-slate-200/80 hover:bg-slate-300 text-slate-700 disabled:opacity-50"
                    }`}
                    title={isDictating ? "Stop recording & transcribe" : "Voice input (any language)"}
                    aria-label={isDictating ? "Stop recording" : "Voice input"}
                  >
                    {isTranscribing ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : isDictating ? (
                      <Square size={13} fill="currentColor" />
                    ) : (
                      <Mic size={15} />
                    )}
                  </button>

                  {/* Conversational Voice Mode Button */}
                  <button
                    id="voice-mode-btn"
                    type="button"
                    onClick={() => {
                      stopInlineDictation();
                      stopMessageSpeech();
                      setVoiceModeOpen(true);
                    }}
                    disabled={isStreaming || isDictating || isTranscribing}
                    className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 disabled:opacity-50 transition"
                    title="Open hands-free Voice Mode"
                    aria-label="Open Voice Mode"
                  >
                    <AudioLines size={15} />
                  </button>

                  <button
                    id="send-btn"
                    onClick={sendMessage}
                    disabled={isStreaming || isTranscribing || !input.trim()}
                    className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white transition shadow-xs"
                    aria-label="Send"
                  >
                    <Send size={15} />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] text-slate-400 font-medium">
                  <div className="flex items-center gap-1.5">
                    <Languages size={12} className="text-slate-400" />
                    <select
                      value={voiceLang}
                      onChange={(e) => setVoiceLang(e.target.value)}
                      aria-label="Preferred response and voice language"
                      className="bg-slate-100 hover:bg-slate-200/70 text-slate-600 border border-slate-200 rounded-md px-1.5 py-0.5 text-[11px] font-medium focus:outline-none"
                    >
                      {VOICE_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="text-center">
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
              </div>
            </footer>
          </>
        )}
      </div>

      {/* Interactive Voice Mode Overlay */}
      {voiceModeOpen && (
        <VoiceModeOverlay
          isOpen={voiceModeOpen}
          onClose={() => setVoiceModeOpen(false)}
          selectedLang={voiceLang}
          onSelectLang={setVoiceLang}
          onSendVoiceMessage={(text, opts) =>
            submitChatMessage(text, { voiceMode: true, ...opts })
          }
          hrNumber={hrNumber}
        />
      )}
    </div>
  );
}
