"use client";

/**
 * app/page.jsx
 *
 * UrbanGaon Assist — Chat UI
 *
 * Layout: collapsible dark sidebar (conversation history) + main chat area.
 * Responses stream token-by-token from Gemini for instant perceived speed.
 *
 * Streaming protocol (see app/api/chat/route.js):
 *   Server streams raw text chunks, then terminates with:
 *   \x00{"needsHR":bool,"conversationId":"string"}
 *   Client splits on \x00 to get display text + metadata.
 */

export const dynamic = "force-dynamic";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import {
  Bot, Send, LogOut, Plus, MessageSquare,
  Menu, X,
} from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Groups a flat conversation list into Today / Yesterday / Last 7 days / Older */
function groupByDate(conversations) {
  const now = new Date();
  const today     = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(+today - 864e5);
  const lastWeek  = new Date(+today - 7 * 864e5);

  const buckets = { "Today": [], "Yesterday": [], "Last 7 days": [], "Older": [] };
  for (const conv of conversations) {
    const d = new Date(conv.timestamp);
    if      (d >= today)     buckets["Today"].push(conv);
    else if (d >= yesterday) buckets["Yesterday"].push(conv);
    else if (d >= lastWeek)  buckets["Last 7 days"].push(conv);
    else                     buckets["Older"].push(conv);
  }
  return Object.entries(buckets).filter(([, items]) => items.length > 0);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Bot size={14} className="text-indigo-400" />
      </div>
      <div className="bg-[#2a2a2a] rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-gray-500" />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-gray-500" />
          <span className="typing-dot w-1.5 h-1.5 rounded-full bg-gray-500" />
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ role, content, needsHR, userMessage, hrNumber, isStreaming }) {
  const isUser = role === "user";

  return (
    <div className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold mt-0.5
        ${isUser ? "bg-indigo-600 text-white" : "bg-indigo-500/20 text-indigo-400"}`}>
        {isUser ? "U" : <Bot size={14} />}
      </div>

      <div className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"} max-w-[78%] sm:max-w-[70%]`}>
        {/* Bubble */}
        <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed prose-chat whitespace-pre-wrap
          ${isUser
            ? "bg-indigo-600 text-white rounded-tr-sm"
            : "bg-[#2a2a2a] text-gray-100 rounded-tl-sm"
          } ${isStreaming ? "streaming-cursor" : ""}`}>
          {content || (isStreaming ? "" : "…")}
        </div>

        {/* WhatsApp escalation button */}
        {!isUser && needsHR && hrNumber && (
          <a
            href={buildWhatsAppLink(hrNumber, userMessage || "")}
            target="_blank"
            rel="noopener noreferrer"
            id="whatsapp-hr-btn"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium text-white transition hover:opacity-90 active:scale-95"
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
}

function Sidebar({ conversations, activeConvId, onSelect, onNew, user, onLogout, isOpen, onClose }) {
  const grouped = groupByDate(conversations);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#111111] flex flex-col sidebar-transition
        ${isOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>

        {/* New chat */}
        <div className="p-3 flex-shrink-0">
          <button
            id="new-chat-btn"
            onClick={onNew}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-white/[0.08] hover:bg-white/[0.06] text-sm text-gray-300 transition group"
          >
            <Plus size={15} className="text-gray-500 group-hover:text-gray-300 transition" />
            New conversation
          </button>
        </div>

        {/* Conversation list */}
        <nav className="flex-1 overflow-y-auto thin-scrollbar px-2 pb-2">
          {grouped.length === 0 ? (
            <p className="text-center text-xs text-gray-600 mt-10 px-4 leading-relaxed">
              No conversations yet.<br />Start chatting to see history here.
            </p>
          ) : (
            grouped.map(([label, items]) => (
              <div key={label} className="mb-2">
                <p className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-600">
                  {label}
                </p>
                {items.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => { onSelect(conv.id); onClose(); }}
                    title={conv.title}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm truncate transition mb-0.5
                      ${activeConvId === conv.id
                        ? "bg-white/[0.1] text-gray-100"
                        : "text-gray-400 hover:bg-white/[0.05] hover:text-gray-200"
                      }`}
                  >
                    {conv.title}
                  </button>
                ))}
              </div>
            ))
          )}
        </nav>

        {/* User footer */}
        <div className="p-3 border-t border-white/[0.08] flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs text-white font-semibold flex-shrink-0">
              {user?.email?.[0]?.toUpperCase() ?? "?"}
            </div>
            <span className="text-xs text-gray-400 truncate flex-1 min-w-0">
              {user?.email}
            </span>
            <button
              id="logout-btn"
              onClick={onLogout}
              title="Sign out"
              className="p-1.5 rounded-lg hover:bg-white/[0.06] text-gray-600 hover:text-gray-300 transition flex-shrink-0"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>

        {/* Mobile close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 rounded-lg text-gray-600 hover:text-gray-300 lg:hidden"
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

  const [conversations, setConversations]   = useState([]);
  const [activeConvId, setActiveConvId]     = useState(null);
  const [messages, setMessages]             = useState([]);
  const [input, setInput]                   = useState("");
  const [isStreaming, setIsStreaming]        = useState(false);
  const [loadingConv, setLoadingConv]       = useState(false);
  const [sidebarOpen, setSidebarOpen]       = useState(false);

  const bottomRef   = useRef(null);
  const textareaRef = useRef(null);
  const hrNumber    = process.env.NEXT_PUBLIC_HR_WHATSAPP_NUMBER;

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
      // Non-fatal — sidebar just stays empty.
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchConversations();
  }, [user, fetchConversations]);

  // ── Load messages for a conversation ──────────────────────────────────────
  const selectConversation = useCallback(async (convId) => {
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
      }
    } catch {
      // Silent — user can still type new messages.
    } finally {
      setLoadingConv(false);
    }
  }, [activeConvId, user]);

  // ── Start a new conversation ───────────────────────────────────────────────
  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    textareaRef.current?.focus();
  };

  // ── Auto-scroll ────────────────────────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  // ── Send message (streaming) ───────────────────────────────────────────────
  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;

    // Capture history before mutating state.
    const historyForAPI = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // Determine (or generate) the conversation ID.
    const convId = activeConvId || crypto.randomUUID();
    if (!activeConvId) setActiveConvId(convId);

    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setIsStreaming(true);

    // Add a streaming placeholder for the bot reply.
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: "", isStreaming: true },
    ]);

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
          { role: "assistant", content: err.error || "Something went wrong.", needsHR: false },
        ]);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const nullIdx = buffer.indexOf("\x00");
        if (nullIdx !== -1) {
          // Terminal signal received — finalize the message.
          const textPart = buffer.slice(0, nullIdx);
          const jsonPart = buffer.slice(nullIdx + 1);
          let meta = { needsHR: false, conversationId: convId };
          try { meta = JSON.parse(jsonPart); } catch { /* ignore */ }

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

          // Refresh sidebar to show new / updated conversation title.
          fetchConversations();
          break;
        } else {
          // Still streaming — render accumulated text in real-time.
          const displayText = buffer.replace(/\[NEEDS_HR\]/g, "").trim();
          setMessages((prev) => [
            ...prev.slice(0, -1),
            { role: "assistant", content: displayText, isStreaming: true },
          ]);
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

  if (loading || !user) return null;

  return (
    <div className="flex h-screen bg-[#1a1a1a] text-gray-100 overflow-hidden">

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
      />

      {/* ── Main area (shifts right on lg to accommodate fixed sidebar) ─── */}
      <div className="flex flex-col flex-1 min-w-0 lg:pl-64">

        {/* Header */}
        <header className="flex items-center gap-3 px-4 sm:px-6 py-3 border-b border-white/[0.06] bg-[#1a1a1a] flex-shrink-0">
          {/* Mobile hamburger */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/[0.06] transition lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu size={18} />
          </button>

          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center flex-shrink-0">
              <Bot size={15} className="text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-gray-100 leading-tight">UrbanGaon Assist</h1>
              <p className="text-[11px] text-gray-500 leading-tight">HR & IT Helpdesk</p>
            </div>
          </div>

          {/* Permanent WhatsApp HR button — always visible */}
          {hrNumber && (
            <a
              id="header-whatsapp-btn"
              href={buildWhatsAppLink(hrNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-white transition hover:opacity-90 active:scale-95 flex-shrink-0"
              style={{ backgroundColor: "#25D366" }}
              title="Contact HR on WhatsApp"
            >
              {/* WhatsApp icon */}
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              <span className="hidden sm:inline">Contact HR</span>
            </a>
          )}
        </header>

        {/* Messages */}
        <main className="flex-1 overflow-y-auto thin-scrollbar px-4 sm:px-6 py-6">
          <div className="max-w-2xl mx-auto flex flex-col gap-5">

            {/* Loading past conversation */}
            {loadingConv && (
              <div className="flex justify-center py-8">
                <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            {/* Empty state */}
            {!loadingConv && messages.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[50vh] text-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <MessageSquare size={24} className="text-indigo-400" />
                </div>
                <div>
                  <p className="text-base font-medium text-gray-300">Hi, I&apos;m UrbanGaon Assist 👋</p>
                  <p className="text-sm text-gray-500 mt-1.5 max-w-xs">
                    Ask me anything about company policies.
                    For anything I can&apos;t answer, I&apos;ll connect you with HR.
                  </p>
                </div>
                {/* Suggested prompts */}
                <div className="flex flex-wrap justify-center gap-2 mt-2">
                  {["How many leave days do I get?", "What's the IT access request process?", "How do I raise a grievance?"].map((q) => (
                    <button
                      key={q}
                      onClick={() => { setInput(q); textareaRef.current?.focus(); }}
                      className="text-xs px-3 py-1.5 rounded-full border border-white/[0.1] text-gray-400 hover:text-gray-200 hover:border-white/[0.2] hover:bg-white/[0.04] transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Message bubbles */}
            {!loadingConv && messages.map((msg, idx) => (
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
        <footer className="flex-shrink-0 bg-[#1a1a1a] border-t border-white/[0.06] px-4 sm:px-6 py-4">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-end gap-3 bg-[#242424] border border-white/[0.08] rounded-2xl px-4 py-3 focus-within:border-indigo-500/50 transition">
              <textarea
                ref={textareaRef}
                id="message-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isStreaming}
                rows={1}
                placeholder="Ask about leave, IT access, onboarding…"
                className="flex-1 bg-transparent resize-none text-sm text-gray-100 placeholder-gray-600 focus:outline-none disabled:opacity-50 max-h-36 overflow-y-auto no-scrollbar"
                style={{ minHeight: "24px" }}
              />
              <button
                id="send-btn"
                onClick={sendMessage}
                disabled={isStreaming || !input.trim()}
                className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-[#333] disabled:cursor-not-allowed text-white transition"
                aria-label="Send"
              >
                <Send size={15} />
              </button>
            </div>
            <p className="text-center text-[11px] text-gray-600 mt-2">
              <kbd className="px-1 py-0.5 bg-[#2a2a2a] rounded text-gray-500 font-mono text-[10px]">Enter</kbd> to send ·{" "}
              <kbd className="px-1 py-0.5 bg-[#2a2a2a] rounded text-gray-500 font-mono text-[10px]">Shift+Enter</kbd> for new line
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
