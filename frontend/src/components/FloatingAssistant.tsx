import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Loader2,
  Maximize2,
  Minimize2,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useToast } from "@/contexts/ToastContext";
import { api, ApiError } from "@/services/api";
import type { ChatMessage } from "@/types/financial";
import { cn } from "@/utils/cn";

const QUICK_PROMPTS = [
  "How can I improve my savings?",
  "Where am I spending the most?",
  "Explain my prediction.",
  "How can I reduce my EMI burden?",
];

export function FloatingAssistant() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();
  const { toast } = useToast();
  const { assessment, predictionResult, report, chatMessages, addChatMessage, clearChat } =
    useAssessment();

  useEffect(() => {
    if (open && !minimized) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, sending, open, minimized]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    addChatMessage(userMsg);
    setInput("");
    setSending(true);

    try {
      const res = await api.sendChatMessage({
        message: trimmed,
        history: [...chatMessages, userMsg],
        assessment,
        predictionResult,
        reportMarkdown: report?.raw_markdown ?? null,
      });
      addChatMessage({
        id: `${Date.now()}-a`,
        role: "assistant",
        content: res.reply,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to reach AI Assistant. Check backend and GEMINI_API_KEY.";
      toast({ title: "Assistant Error", description: msg, variant: "error" });
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              height: minimized ? "auto" : undefined,
            }}
            exit={{ opacity: 0, y: 18, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={cn(
              "w-[390px] max-w-[calc(100vw-2rem)] rounded-2xl border shadow-2xl flex flex-col overflow-hidden backdrop-blur-md",
              "border-slate-200 bg-white dark:border-navy-700 dark:bg-navy-850",
              minimized ? "h-auto" : "h-[540px] max-h-[calc(100vh-7rem)]"
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-navy-700/80 px-4 py-3 bg-slate-50/90 dark:bg-navy-900/90">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-mint-400/15 dark:text-mint-400">
                  <Sparkles className="h-4 w-4" />
                  <span
                    className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-navy-900 bg-emerald-500 dark:bg-mint-400"
                    title="Online"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      FinPulse AI
                    </p>
                    <span className="rounded-full bg-emerald-50 dark:bg-mint-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-mint-400">
                      Online
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {predictionResult
                      ? `Context: ${predictionResult.prediction}`
                      : `${assessment.department} profile`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                {chatMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={clearChat}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-navy-800 dark:hover:text-slate-100 transition-colors"
                    title="Clear conversation"
                    aria-label="Clear conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMinimized((m) => !m)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-navy-800 dark:hover:text-slate-100 transition-colors"
                  title={minimized ? "Restore chat" : "Minimize chat"}
                  aria-label={minimized ? "Restore chat" : "Minimize chat"}
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setMinimized(false);
                    navigate("/assistant");
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-navy-800 dark:hover:text-slate-100 transition-colors"
                  title="Open full assistant page"
                  aria-label="Open full assistant page"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setMinimized(false);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-navy-800 dark:hover:text-slate-100 transition-colors"
                  title="Close"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {!minimized && (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-white dark:bg-navy-850">
                  {chatMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-3 space-y-3.5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-mint-400/15 dark:text-mint-400">
                        <Bot className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                          Ask FinPulse AI
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Powered by Gemini with your live assessment, health prediction, and report context.
                        </p>
                      </div>
                      <div className="flex flex-col gap-1.5 w-full pt-1">
                        {QUICK_PROMPTS.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => sendMessage(q)}
                            className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-700 hover:border-emerald-500/50 hover:text-emerald-700 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200 dark:hover:border-mint-400/50 dark:hover:text-mint-400 transition-colors text-left"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <>
                      {chatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={cn(
                            "flex items-start gap-2",
                            msg.role === "user" ? "justify-end" : "justify-start"
                          )}
                        >
                          {msg.role === "assistant" && (
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-mint-400/15 dark:text-mint-400 mt-0.5">
                              <Bot className="h-3.5 w-3.5" />
                            </div>
                          )}
                          <div
                            className={cn(
                              "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap",
                              msg.role === "user"
                                ? "bg-emerald-600 text-white font-medium dark:bg-mint-400 dark:text-navy-950"
                                : "bg-slate-100 border border-slate-200/80 text-slate-800 dark:bg-navy-900 dark:border-navy-700/80 dark:text-slate-200"
                            )}
                          >
                            {msg.content}
                          </div>
                          {msg.role === "user" && (
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-600 dark:bg-navy-800 dark:text-slate-300 mt-0.5">
                              <User className="h-3.5 w-3.5" />
                            </div>
                          )}
                        </div>
                      ))}
                      {sending && (
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-mint-400/15 dark:text-mint-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          </div>
                          <span className="rounded-xl bg-slate-100 dark:bg-navy-900 px-3 py-2 border border-slate-200/70 dark:border-navy-700/80">
                            Generating response...
                          </span>
                        </div>
                      )}
                      <div ref={bottomRef} />
                    </>
                  )}
                </div>

                {/* Input Composer */}
                <form
                  onSubmit={handleSubmit}
                  className="border-t border-slate-200/90 dark:border-navy-700/80 bg-slate-50/90 dark:bg-navy-900/80 p-2.5 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask FinPulse AI..."
                    disabled={sending}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-navy-600 dark:bg-navy-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-mint-400 dark:focus:ring-mint-400"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || sending}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-mint-400 dark:text-navy-950 dark:hover:bg-mint-400/90 disabled:opacity-50 transition-colors"
                    aria-label="Send message"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => {
          if (open && minimized) {
            setMinimized(false);
          } else {
            setOpen((o) => !o);
          }
        }}
        title="Ask FinPulse AI"
        aria-label="Ask FinPulse AI"
        className={cn(
          "group relative flex items-center gap-2.5 rounded-full px-4 py-3 text-sm font-semibold transition-all duration-200",
          "bg-emerald-600 text-white hover:bg-emerald-700 shadow-[0_8px_24px_rgba(5,150,105,0.32)]",
          "dark:bg-mint-400 dark:text-navy-950 dark:hover:bg-mint-400/95 dark:shadow-[0_8px_28px_rgba(47,217,176,0.35)]",
          "hover:scale-[1.03] active:scale-[0.98]"
        )}
      >
        <span className="relative flex h-4 w-4 items-center justify-center">
          {open ? <X className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          {!open && (
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white dark:bg-navy-950 opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-200 dark:bg-navy-950" />
            </span>
          )}
        </span>
        <span className="hidden sm:inline">{open ? "Close" : "Ask FinPulse AI"}</span>
      </button>
    </div>
  );
}
