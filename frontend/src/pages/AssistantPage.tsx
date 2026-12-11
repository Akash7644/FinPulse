import React, { useEffect, useRef, useState } from "react";
import { Bot, Loader2, Send, Sparkles, Trash2, User } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { useAssessment } from "@/contexts/AssessmentContext";
import { useToast } from "@/contexts/ToastContext";
import { api, ApiError } from "@/services/api";
import type { ChatMessage } from "@/types/financial";
import { cn } from "@/utils/cn";

const SUGGESTED_QUESTIONS = [
  "How can I improve my savings?",
  "Where am I spending the most money?",
  "Explain my financial health prediction.",
  "How much money is left after expenses?",
  "How can I reduce my EMI burden?",
  "Explain my financial report.",
];

export function AssistantPage() {
  const { assessment, predictionResult, report, chatMessages, addChatMessage, clearChat } =
    useAssessment();
  const { toast } = useToast();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, sending]);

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

      const assistantMsg: ChatMessage = {
        id: `${Date.now()}-a`,
        role: "assistant",
        content: res.reply,
        timestamp: new Date().toISOString(),
      };
      addChatMessage(assistantMsg);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to reach AI Financial Assistant. Check backend and GEMINI_API_KEY.";
      toast({ title: "Chat Error", description: msg, variant: "error" });
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] lg:h-[calc(100vh-7.5rem)] max-w-4xl mx-auto gap-4">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AI Financial Assistant
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="text-xs text-slate-500 dark:text-slate-400">Context attached:</span>
            <Badge tone="mint">{assessment.department} Profile</Badge>
            {predictionResult ? (
              <Badge tone="mint">Health: {predictionResult.prediction}</Badge>
            ) : (
              <Badge tone="gold">No ML Prediction Yet</Badge>
            )}
            {report && <Badge tone="neutral">AI Report Loaded</Badge>}
          </div>
        </div>

        {chatMessages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearChat}>
            <Trash2 className="h-4 w-4" />
            Clear Chat
          </Button>
        )}
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {chatMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-mint-400/15 dark:text-mint-400">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Ask FinPulse AI About Your Finances
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  I answer using your real assessment numbers, financial health prediction, and generated report. Educational guidance only — never product recommendations or invented figures.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-700 hover:border-emerald-500/50 hover:text-emerald-700 dark:border-navy-600 dark:bg-navy-900/90 dark:text-slate-200 dark:hover:border-mint-400/50 dark:hover:text-mint-400 transition-colors text-left"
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
                    "flex items-start gap-3",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-mint-400/15 dark:text-mint-400 mt-0.5">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                      msg.role === "user"
                        ? "bg-emerald-600 text-white font-medium dark:bg-mint-400 dark:text-navy-950"
                        : "bg-slate-100 border border-slate-200/80 text-slate-800 dark:bg-navy-900 dark:border-navy-700/80 dark:text-slate-200"
                    )}
                  >
                    {msg.content}
                  </div>

                  {msg.role === "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600 dark:bg-navy-800 dark:text-slate-300 mt-0.5">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-mint-400/15 dark:text-mint-400">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-100 dark:border-navy-700/80 dark:bg-navy-900 px-4 py-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600 dark:text-mint-400" />
                    Generating response...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* Suggested pills when chat is active */}
        {chatMessages.length > 0 && (
          <div className="border-t border-slate-200/70 bg-slate-50/70 dark:border-navy-700/60 dark:bg-navy-900/50 px-4 py-2 flex gap-2 overflow-x-auto">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q)}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-600 hover:border-emerald-500/50 hover:text-emerald-700 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300 dark:hover:border-mint-400/50 dark:hover:text-mint-400 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200/80 bg-slate-50/90 dark:border-navy-700/80 dark:bg-navy-900/80 p-3 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your savings, expenses, EMI burden, or prediction..."
            disabled={sending}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 dark:border-navy-600 dark:bg-navy-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-mint-400 dark:focus:ring-mint-400"
          />
          <Button type="submit" disabled={!input.trim() || sending}>
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
