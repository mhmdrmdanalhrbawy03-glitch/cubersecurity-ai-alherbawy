import { useEffect, useRef, useState } from "react";
import { Loader2, Send, Trash2 } from "lucide-react";
import type { ChatMessage } from "../types/app";
import { SafeMarkdown } from "./SafeMarkdown";

interface AiAssistantProps {
  initialPrompt?: string;
  onPromptConsumed?: () => void;
}

const STARTER_PROMPTS = [
  "ما هي أفضل خطة عملية لحماية حساباتي الشخصية ومطوّري GitHub من الاختراق؟",
  "اشرح الفرق بين التشفير المتماثل وغير المتماثل والتجزئة (Hashing) بأمثلة بسيطة.",
  "كيف أحمي تطبيق الذكاء الاصطناعي الخاص بي من هجمات Prompt Injection؟",
  "اكتب لي دالة TypeScript آمنة لتحديد معدل الطلبات (Rate Limiting) في Express.",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "أهلاً بك في **المساعد الذكي لمنصة مدار**. يمكنني مساعدتك في البرمجة، وتطوير تطبيقات الذكاء الاصطناعي، والأمن السيبراني الدفاعي، وحماية الحسابات، ومراجعة الأكواد. اطرح سؤالك أو اختر أحد المواضيع السريعة بالأسفل.",
  timestamp: new Date().toISOString(),
};

export function AiAssistant({ initialPrompt, onPromptConsumed }: AiAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "welcome")
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "chat", messages: apiMessages }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر الحصول على إجابة الآن.");
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch {
      setError("تعذر الاتصال بخدمة المساعد الذكي. تحقق من الاتصال وحاول مجدداً.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      void sendMessage(initialPrompt);
      onPromptConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            إرشاد دفاعي وتعليمي · برمجة وذكاء اصطناعي وأمن سيبراني
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">المساعد الذكي</h1>
        </div>
        {messages.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setMessages([INITIAL_MESSAGE]);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>محادثة جديدة</span>
          </button>
        )}
      </div>

      {/* Chat Viewport */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col min-h-[520px] max-h-[70vh]">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-start" : "justify-end"}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[82%] rounded-xl px-4 py-3 ${
                  msg.role === "user"
                    ? "bg-blue-700 text-white dark:bg-sky-600"
                    : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                }`}
              >
                <p
                  className={`text-[11px] mb-1 font-medium ${
                    msg.role === "user" ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {msg.role === "user" ? "أنت" : "المساعد التقني"}
                </p>
                {msg.role === "user" ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <SafeMarkdown text={msg.text} />
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-end">
              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-blue-700 dark:text-sky-400" />
                <span>جارٍ إعداد الإجابة...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-sm text-red-800 dark:text-red-300">
              {error}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Starter prompts when conversation is fresh */}
        {messages.length === 1 && (
          <div className="px-5 sm:px-6 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="text-right text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="border-t border-slate-200 dark:border-slate-800 p-4 flex items-end gap-3 bg-slate-50/60 dark:bg-slate-950/60"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder="اسأل عن البرمجة، ثغرات الويب، الذكاء الاصطناعي، أو حماية الحسابات..."
            className="flex-1 resize-none px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 h-[44px] text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4 rotate-180" />
            <span>إرسال</span>
          </button>
        </form>
      </div>
    </section>
  );
}
