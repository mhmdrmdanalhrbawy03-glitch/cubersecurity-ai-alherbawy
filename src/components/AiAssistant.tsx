import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bug,
  Check,
  Code2,
  Copy,
  Globe,
  Loader2,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { User } from "firebase/auth";
import type { AssistantMode, ChatMessage, SavedConversation } from "../types/app";
import {
  deleteUserConversation,
  loadUserConversations,
  saveUserConversation,
} from "../lib/firestoreService";
import { SafeMarkdown } from "./SafeMarkdown";

interface AiAssistantProps {
  user: User | null;
  initialPrompt?: string;
  initialMode?: AssistantMode;
  onPromptConsumed?: () => void;
  onRequestAuth?: () => void;
}

const MODES: Array<{
  id: AssistantMode;
  label: string;
  subtitle: string;
  icon: typeof Code2;
  starters: string[];
}> = [
  {
    id: "tutor",
    label: "معلم برمجة",
    subtitle: "تعلم أي لغة برمجة خطوة بخطوة",
    icon: Code2,
    starters: [
      "اشرح لي بايثون من الصفر بخطة عملية لمدة 14 يوماً.",
      "ما الفرق بين JavaScript وTypeScript وأيهما أتعلم أولاً؟",
      "اشرح لي هياكل البيانات الأساسية بأمثلة بسيطة.",
      "أعطني 5 مشاريع صغيرة مناسبة لمبتدئ في البرمجة.",
    ],
  },
  {
    id: "web-builder",
    label: "باني مواقع",
    subtitle: "تصميم وإنشاء مواقع ويب متجاوبة",
    icon: Globe,
    starters: [
      "ابنِ لي صفحة هبوط عربية بسيطة بـ HTML وCSS لعرض أعمالي.",
      "كيف أربط واجهة React بخادم Node.js وقاعدة بيانات؟",
      "ما أفضل طريقة لتعلم Flexbox وCSS Grid بسرعة؟",
      "كيف أرفع موقعي على الإنترنت مع شهادة HTTPS مجانية؟",
    ],
  },
  {
    id: "debugger",
    label: "مصحح أخطاء",
    subtitle: "اكتشف أخطاء الكود واحصل على الحل",
    icon: Bug,
    starters: [
      "راجع دالة تسجيل الدخول الخاصة بي واكتشف الأخطاء الشائعة.",
      "لماذا يظهر لي خطأ CORS عند استدعاء الـ API من المتصفح؟",
      "كيف أتخلص من خطأ Cannot read properties of undefined؟",
      "حسّن أداء هذه الحلقة المتداخلة لتعمل أسرع.",
    ],
  },
  {
    id: "ai-mentor",
    label: "خبير AI",
    subtitle: "نماذج اللغة وRAG وهندسة الأوامر",
    icon: Sparkles,
    starters: [
      "كيف أبني شات بوت يجيب من ملفاتي الخاصة باستخدام RAG؟",
      "اكتب لي System Prompt احترافياً ومحصّناً لمساعد خدمة عملاء.",
      "ما الفرق بين التدريب الدقيق (Fine-tuning) وRAG؟",
      "كيف أحمي تطبيق الذكاء الاصطناعي من Prompt Injection؟",
    ],
  },
  {
    id: "security",
    label: "خبير أمن سيبراني",
    subtitle: "دفاع وحماية الحسابات والمواقع",
    icon: ShieldCheck,
    starters: [
      "ما أفضل خطة لحماية حسابات البريد والبنك والتواصل الاجتماعي؟",
      "اشرح الفرق بين التشفير المتماثل وغير المتماثل والـ Hash.",
      "كيف أحمي موقعي من ثغرات SQL Injection وXSS؟",
      "ماذا أفعل فوراً لو شككت أن حسابي تم اختراقه؟",
    ],
  },
];

const LOCAL_CONV_KEY = "madar_ai_conversations_v2";

function loadLocalConversations(): SavedConversation[] {
  try {
    const raw = localStorage.getItem(LOCAL_CONV_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

function saveLocalConversations(list: SavedConversation[]) {
  try {
    localStorage.setItem(LOCAL_CONV_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore
  }
}

function makeWelcome(mode: AssistantMode): ChatMessage {
  const meta = MODES.find((m) => m.id === mode) || MODES[0];
  return {
    id: "welcome",
    role: "assistant",
    text: `مرحباً بك في وضع **${meta.label}** داخل منصة مدار. ${meta.subtitle}. اكتب سؤالك أو ألصق الكود الذي تعمل عليه أو اختر أحد الاقتراحات بالأسفل.`,
    timestamp: new Date().toISOString(),
  };
}

export function AiAssistant({
  user,
  initialPrompt,
  initialMode,
  onPromptConsumed,
  onRequestAuth,
}: AiAssistantProps) {
  const [mode, setMode] = useState<AssistantMode>(initialMode || "tutor");
  const [conversations, setConversations] = useState<SavedConversation[]>(() => loadLocalConversations());
  const [activeConvId, setActiveConvId] = useState<string>(() => `conv_${Date.now()}`);
  const [isConvSaved, setIsConvSaved] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([makeWelcome(initialMode || "tutor")]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const activeModeMeta = useMemo(() => MODES.find((m) => m.id === mode) || MODES[0], [mode]);

  // Load cloud conversations when signed in
  useEffect(() => {
    let active = true;
    if (!user) {
      setConversations(loadLocalConversations());
      return;
    }
    loadUserConversations(user)
      .then((cloudList) => {
        if (active) setConversations(cloudList);
      })
      .catch(() => {
        // Keep local fallback if rules/network temporarily fail
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  const startNewChat = (nextMode?: AssistantMode) => {
    const targetMode = nextMode || mode;
    setMode(targetMode);
    setActiveConvId(`conv_${Date.now()}`);
    setIsConvSaved(false);
    setMessages([makeWelcome(targetMode)]);
    setError(null);
  };

  const openConversation = (conv: SavedConversation) => {
    setActiveConvId(conv.id);
    setIsConvSaved(true);
    setMode(conv.mode);
    setMessages(conv.messages.length > 0 ? conv.messages : [makeWelcome(conv.mode)]);
    setError(null);
  };

  const removeConversation = async (id: string) => {
    const next = conversations.filter((c) => c.id !== id);
    setConversations(next);
    if (user?.emailVerified) {
      try {
        await deleteUserConversation(user, id);
      } catch {
        // ignore
      }
    } else {
      saveLocalConversations(next);
    }
    if (activeConvId === id) {
      startNewChat();
    }
  };

  const sendMessage = async (rawText: string, modeOverride?: AssistantMode) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;
    const currentMode = modeOverride || mode;
    if (modeOverride && modeOverride !== mode) setMode(modeOverride);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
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
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          assistantMode: currentMode,
          messages: apiMessages,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر الحصول على إجابة حالياً.");
        return;
      }

      const aiMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        text: data.reply,
        timestamp: new Date().toISOString(),
      };

      const updatedMessages = [...nextHistory, aiMsg];
      setMessages(updatedMessages);

      // Persist thread title & preview
      const realMessages = updatedMessages.filter((m) => m.id !== "welcome");
      const title = (realMessages[0]?.text || trimmed).slice(0, 60);
      const preview = aiMsg.text.replace(/\s+/g, " ").slice(0, 140);
      const savedEntry: SavedConversation = {
        id: activeConvId,
        title,
        mode: currentMode,
        preview,
        messages: realMessages.slice(-24),
        updatedAt: new Date().toISOString(),
      };

      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== activeConvId);
        const nextList = [savedEntry, ...filtered].slice(0, 25);
        if (!user?.emailVerified) {
          saveLocalConversations(nextList);
        }
        return nextList;
      });

      if (user?.emailVerified) {
        try {
          await saveUserConversation(user, {
            id: activeConvId,
            title,
            mode: currentMode,
            messages: realMessages,
            isNew: !isConvSaved,
          });
          setIsConvSaved(true);
        } catch {
          // Non-fatal: still shown in UI
        }
      }
    } catch {
      setError("تعذر الاتصال بخدمة المساعد الذكي. تحقق من الاتصال وحاول مجدداً.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      void sendMessage(initialPrompt, initialMode);
      onPromptConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Mode Switcher */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              استوديو المساعد الذكي · 5 أوضاع متخصصة · حفظ تلقائي للمحادثات
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              المساعد الذكي الشامل
            </h1>
          </div>

          {!user && onRequestAuth && (
            <button
              type="button"
              onClick={onRequestAuth}
              className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              سجّل دخولك لمزامنة محادثاتك على السحابة ←
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  if (messages.length === 1 && messages[0].id === "welcome") {
                    setMessages([makeWelcome(m.id)]);
                  }
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white border-slate-900 dark:bg-sky-600 dark:border-sky-600"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: History Sidebar + Chat Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
        {/* Saved Conversations */}
        <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
          <button
            type="button"
            onClick={() => startNewChat()}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>محادثة جديدة</span>
          </button>

          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 pt-1">
            {user?.emailVerified ? "المحادثات المحفوظة سحابياً" : "المحادثات المحفوظة محلياً"}
          </p>

          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">لا توجد محادثات محفوظة بعد.</p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group flex items-start justify-between gap-2 p-2.5 rounded-lg border transition-colors ${
                    conv.id === activeConvId
                      ? "bg-blue-50/80 border-blue-200 dark:bg-sky-950/30 dark:border-sky-800"
                      : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openConversation(conv)}
                    className="flex-1 text-right min-w-0 cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {conv.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {MODES.find((m) => m.id === conv.mode)?.label || "عام"}
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-label="حذف المحادثة"
                    onClick={() => void removeConversation(conv.id)}
                    className="p-1 text-slate-400 hover:text-red-600 transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Chat Window */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col min-h-[560px] max-h-[75vh]">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-[94%] sm:max-w-[84%] rounded-2xl px-4 py-3.5 ${
                    msg.role === "user"
                      ? "bg-blue-700 text-white dark:bg-sky-600"
                      : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 mb-1.5">
                    <span
                      className={`text-[11px] font-semibold ${
                        msg.role === "user" ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {msg.role === "user" ? "أنت" : activeModeMeta.label}
                    </span>
                    {msg.role === "assistant" && msg.id !== "welcome" && (
                      <button
                        type="button"
                        onClick={() => void copyText(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === msg.id ? "نُسخ" : "نسخ"}</span>
                      </button>
                    )}
                  </div>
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
                <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-700 dark:text-sky-400" />
                  <span>جارٍ كتابة الإجابة...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-sm text-red-800 dark:text-red-300">
                {error}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Starter Prompts */}
          {messages.length === 1 && (
            <div className="px-5 sm:px-6 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeModeMeta.starters.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="text-right text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-600 dark:hover:border-sky-500 hover:bg-blue-50/40 dark:hover:bg-sky-950/20 transition-colors cursor-pointer"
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
            className="border-t border-slate-200 dark:border-slate-800 p-4 flex items-end gap-3 bg-slate-50/70 dark:bg-slate-950/70"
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
              placeholder={`اكتب سؤالك في وضع ${activeModeMeta.label}...`}
              className="flex-1 resize-none px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 h-[44px] text-sm font-semibold rounded-xl bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4 rotate-180" />
              <span>إرسال</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
