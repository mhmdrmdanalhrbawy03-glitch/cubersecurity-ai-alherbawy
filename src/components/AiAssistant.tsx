import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bug,
  Check,
  Code2,
  Copy,
  Download,
  Globe,
  Layers,
  Loader2,
  MessageCircleHeart,
  MessageSquarePlus,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Target,
  Trash2,
  X,
} from "lucide-react";
import type { User } from "firebase/auth";
import type {
  AssistantMode,
  ChatMessage,
  SavedConversation,
  ThinkingDepth,
} from "../types/app";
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
  onOpenCodeInIde?: (code: string, lang: string) => void;
}

const MODES: Array<{
  id: AssistantMode;
  label: string;
  subtitle: string;
  icon: typeof Code2;
  starters: string[];
}> = [
  {
    id: "hemaya",
    label: "مساعد حماية",
    subtitle: "دعم سري لمواجهة الابتزاز والتهديد",
    icon: MessageCircleHeart,
    starters: [
      "شخص يهددني بنشر صوري الخاصة، أتصرف إزاي حالاً؟",
      "ما هي أداة StopNCII وكيف أستخدمها دون رفع صوري؟",
      "حسابي مخترق وشخص ينتحل شخصيتي، ما الخطوات بالترتيب؟",
      "كيف أوثّق أدلة الابتزاز قبل التبليغ الرسمي؟",
    ],
  },
  {
    id: "formata",
    label: "مساعد الفرمطة",
    subtitle: "حقيقة اللينك اللي بيفرمت واسترداد البيانات",
    icon: Smartphone,
    starters: [
      "هل هناك لينك يفرمت الهاتف بمجرد الضغط عليه؟",
      "هاتفي اتسرق — كيف أنفذ فرمطة قانونية عن بُعد لحماية صوري؟",
      "تم مسح هاتفي، ما الذي يمكن استعادته من السحابة؟",
      "ما أفضل إعدادات تأمين قبل حدوث أي سرقة أو مسح؟",
    ],
  },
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
      "ابنِ لي صفحة هبوط عربية كاملة بـ HTML وCSS لعرض أعمالي.",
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
    id: "architect",
    label: "مهندس أنظمة",
    subtitle: "تصميم قواعد البيانات وAPIs والأداء",
    icon: Layers,
    starters: [
      "صمّم لي مخطط قاعدة بيانات SQL لتطبيق متجر إلكتروني آمن.",
      "ما الفرق بين REST API وGraphQL ومتى أستخدم كل منهما؟",
      "كيف أصمّم نظام مصادقة آمن باستخدام Sessions أو JWT؟",
      "ما أفضل ممارسات تنظيم مجلدات مشروع React وNode.js؟",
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
      "ما أفضل خطة لحماية حسابات واتساب والبريد والبنك؟",
      "اشرح الفرق بين التشفير المتماثل وغير المتماثل والـ Hash.",
      "كيف أحمي موقعي من ثغرات SQL Injection وXSS؟",
      "ماذا أفعل فوراً لو شككت أن حسابي تم اختراقه؟",
    ],
  },
  {
    id: "ctf-coach",
    label: "مدرّب أمان دفاعي",
    subtitle: "فهم OWASP وتحليل السجلات والتشفير",
    icon: Target,
    starters: [
      "اشرح لي أهم 5 ثغرات في OWASP Top 10 وكيفية الدفاع ضدها.",
      "كيف أحلّل سجل Nginx لاكتشاف محاولات brute-force؟",
      "أعطني تدريباً عملياً آمناً لفهم صلاحيات Linux (chmod).",
      "كيف أميّز بين IDOR وCSRF وكيف أمنع كليهما في Backend؟",
    ],
  },
];

const DEPTH_OPTIONS: Array<{ id: ThinkingDepth; label: string }> = [
  { id: "low", label: "سريع" },
  { id: "medium", label: "متوازن" },
  { id: "high", label: "عميق" },
];

const LOCAL_CONV_KEY = "madar_ai_conversations_v2";

function loadLocalConversations(): SavedConversation[] {
  try {
    const raw = localStorage.getItem(LOCAL_CONV_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 25) : [];
  } catch {
    return [];
  }
}

function saveLocalConversations(list: SavedConversation[]) {
  try {
    localStorage.setItem(LOCAL_CONV_KEY, JSON.stringify(list.slice(0, 25)));
  } catch {
    // ignore
  }
}

function makeWelcome(mode: AssistantMode): ChatMessage {
  const meta = MODES.find((m) => m.id === mode) || MODES[0];
  return {
    id: "welcome",
    role: "assistant",
    text: `مرحباً بك في وضع **${meta.label}** داخل استوديو مدار المطوّر. ${meta.subtitle}. الإجابات تُبثّ مباشرة فور توليدها، ويمكنك إرفاق كود أو فتح أي كود ناتج مباشرة داخل **محرر الأكواد (مدار Studio)**.`,
    timestamp: new Date().toISOString(),
  };
}

export function AiAssistant({
  user,
  initialPrompt,
  initialMode,
  onPromptConsumed,
  onRequestAuth,
  onOpenCodeInIde,
}: AiAssistantProps) {
  const [mode, setMode] = useState<AssistantMode>(initialMode || "tutor");
  const [depth, setDepth] = useState<ThinkingDepth>("medium");
  const [conversations, setConversations] = useState<SavedConversation[]>(() => loadLocalConversations());
  const [convSearch, setConvSearch] = useState("");
  const [activeConvId, setActiveConvId] = useState<string>(() => `conv_${Date.now()}`);
  const [isConvSaved, setIsConvSaved] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([makeWelcome(initialMode || "tutor")]);
  const [input, setInput] = useState("");
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachedCode, setAttachedCode] = useState("");
  const [attachedLang, setAttachedLang] = useState("javascript");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const activeModeMeta = useMemo(() => MODES.find((m) => m.id === mode) || MODES[0], [mode]);

  const filteredConversations = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) => c.title.toLowerCase().includes(q) || c.preview.toLowerCase().includes(q),
    );
  }, [conversations, convSearch]);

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
        // Keep local fallback gracefully
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  const startNewChat = (nextMode?: AssistantMode) => {
    abortRef.current?.abort();
    const targetMode = nextMode || mode;
    setMode(targetMode);
    setActiveConvId(`conv_${Date.now()}`);
    setIsConvSaved(false);
    setMessages([makeWelcome(targetMode)]);
    setError(null);
    setLoading(false);
  };

  const openConversation = (conv: SavedConversation) => {
    abortRef.current?.abort();
    setActiveConvId(conv.id);
    setIsConvSaved(true);
    setMode(conv.mode);
    setMessages(conv.messages.length > 0 ? conv.messages : [makeWelcome(conv.mode)]);
    setError(null);
    setLoading(false);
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

  const exportMarkdown = () => {
    const real = messages.filter((m) => m.id !== "welcome");
    if (!real.length) return;
    const content = real
      .map((m) => `### ${m.role === "user" ? "أنت" : activeModeMeta.label}\n\n${m.text}\n`)
      .join("\n---\n\n");
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `madar-chat-${activeModeMeta.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const persistThread = async (updatedMessages: ChatMessage[], currentMode: AssistantMode) => {
    const realMessages = updatedMessages.filter((m) => m.id !== "welcome");
    if (!realMessages.length) return;
    const title = (realMessages[0]?.text || "محادثة جديدة").slice(0, 60);
    const lastAi = [...realMessages].reverse().find((m) => m.role === "assistant");
    const preview = (lastAi?.text || "").replace(/\s+/g, " ").slice(0, 140);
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
        // non-fatal
      }
    }
  };

  const sendMessage = async (
    rawText: string,
    modeOverride?: AssistantMode,
    historyOverride?: ChatMessage[],
  ) => {
    const baseText = rawText.trim();
    const trimmed =
      baseText && attachedCode.trim()
        ? `${baseText}\n\n\`\`\`${attachedLang}\n${attachedCode.trim()}\n\`\`\``
        : baseText;
    if (!trimmed || loading) return;

    const currentMode = modeOverride || mode;
    if (modeOverride && modeOverride !== mode) setMode(modeOverride);

    const baseHistory = historyOverride ?? messages;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const aiMsgId = `a_${Date.now()}`;
    const placeholderAi: ChatMessage = {
      id: aiMsgId,
      role: "assistant",
      text: "",
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...baseHistory, userMsg];
    setMessages([...nextHistory, placeholderAi]);
    setInput("");
    setAttachedCode("");
    setAttachOpen(false);
    setError(null);
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "welcome")
        .slice(-14)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch("/api/ai/chat-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assistantMode: currentMode,
          thinkingLevel: depth,
          messages: apiMessages,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => ({}));
        setError(errJson.error || "تعذر الحصول على إجابة حالياً.");
        setMessages(nextHistory);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";
      let receivedError = false;

      const handleChunk = (chunk: string) => {
        const line = chunk.trim();
        if (!line.startsWith("data:")) return;
        try {
          const payload = JSON.parse(line.slice(5).trim()) as {
            type: string;
            text?: string;
            error?: string;
          };
          if (payload.type === "delta" && payload.text) {
            accumulated += payload.text;
            setMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? { ...m, text: accumulated } : m)),
            );
          } else if (payload.type === "error" && payload.error) {
            receivedError = true;
            setError(payload.error);
          }
        } catch {
          // skip malformed chunk
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const chunk of events) {
          handleChunk(chunk);
        }
      }
      if (buffer.trim()) {
        handleChunk(buffer);
      }

      if (accumulated.trim()) {
        const finalList = [
          ...nextHistory,
          { id: aiMsgId, role: "assistant" as const, text: accumulated, timestamp: new Date().toISOString() },
        ];
        setMessages(finalList);
        await persistThread(finalList, currentMode);
      } else {
        setMessages(nextHistory);
        if (!receivedError) {
          setError("لم تصل إجابة من الخادم. تحقّق من إعداد مفتاح Gemini في Settings > Secrets ثم أعد المحاولة.");
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError("تعذر الاتصال بخدمة المساعد الذكي. تحقق من الاتصال وحاول مجدداً.");
        setMessages(nextHistory);
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const regenerateLast = () => {
    if (loading) return;
    const lastUserIdx = [...messages].map((m) => m.role).lastIndexOf("user");
    if (lastUserIdx === -1) return;
    const lastUserMsg = messages[lastUserIdx];
    const prior = messages.slice(0, lastUserIdx);
    void sendMessage(lastUserMsg.text, mode, prior);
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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              استوديو المساعد الذكي · 9 خبراء متخصصين · بث مباشر فوري
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              المساعد الذكي المطوّر
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Thinking Depth Selector */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
              {DEPTH_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDepth(opt.id)}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    depth === opt.id
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {!user && onRequestAuth && (
              <button
                type="button"
                onClick={onRequestAuth}
                className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                سجّل دخولك لمزامنة محادثاتك ←
              </button>
            )}
          </div>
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
      <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-6 items-start">
        {/* Saved Conversations */}
        <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => startNewChat()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>محادثة جديدة</span>
            </button>
            <button
              type="button"
              title="تصدير Markdown"
              onClick={exportMarkdown}
              className="px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={convSearch}
              onChange={(e) => setConvSearch(e.target.value)}
              placeholder="ابحث في المحادثات..."
              className="w-full pr-8 pl-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs outline-none focus:border-blue-600"
            />
          </div>

          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {user?.emailVerified ? "المحادثات المحفوظة سحابياً" : "المحادثات المحفوظة محلياً"}
          </p>

          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">لا توجد محادثات مطابقة.</p>
            ) : (
              filteredConversations.map((conv) => (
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
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col min-h-[580px] max-h-[78vh]">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {messages.map((msg, idx) => {
              const isLastAi = msg.role === "assistant" && msg.id !== "welcome" && idx === messages.length - 1;
              return (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`max-w-[94%] sm:max-w-[85%] rounded-2xl px-4 py-3.5 ${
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
                      {msg.role === "assistant" && msg.id !== "welcome" && msg.text && (
                        <div className="flex items-center gap-3">
                          {isLastAi && !loading && (
                            <button
                              type="button"
                              onClick={regenerateLast}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>إعادة توليد</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void copyText(msg.id, msg.text)}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                          >
                            {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedId === msg.id ? "نُسخ" : "نسخ"}</span>
                          </button>
                        </div>
                      )}
                    </div>
                    {msg.role === "user" ? (
                      <SafeMarkdown text={msg.text} />
                    ) : msg.text ? (
                      <SafeMarkdown
                        text={msg.text}
                        onOpenInEditor={onOpenCodeInIde}
                        openInEditorLabel="افتح في المحرر"
                      />
                    ) : (
                      <div className="inline-flex items-center gap-2 text-sm text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-700 dark:text-sky-400" />
                        <span>يفكر ويكتب الإجابة...</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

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

          {/* Optional Attached Code Box */}
          {attachOpen && (
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold">إرفاق كود مع السؤال:</span>
                  <select
                    value={attachedLang}
                    onChange={(e) => setAttachedLang(e.target.value)}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                  >
                    {["javascript", "typescript", "python", "html", "css", "sql", "php", "java", "cpp", "json", "bash"].map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachOpen(false);
                    setAttachedCode("");
                  }}
                  className="p-1 text-slate-500 hover:text-red-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                dir="ltr"
                rows={4}
                value={attachedCode}
                onChange={(e) => setAttachedCode(e.target.value)}
                placeholder="ألصق الكود هنا..."
                className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs outline-none focus:border-blue-600"
              />
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="border-t border-slate-200 dark:border-slate-800 p-4 flex items-end gap-2.5 bg-slate-50/70 dark:bg-slate-950/70"
          >
            <button
              type="button"
              title="إرفاق كود"
              onClick={() => setAttachOpen((o) => !o)}
              className={`h-[44px] px-3 rounded-xl border transition-colors cursor-pointer ${
                attachOpen || attachedCode
                  ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-sky-950/40 dark:text-sky-400"
                  : "border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900"
              }`}
            >
              <Paperclip className="w-4 h-4" />
            </button>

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

            {loading ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 h-[44px] text-sm font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>إيقاف</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 h-[44px] text-sm font-semibold rounded-xl bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4 rotate-180" />
                <span>إرسال</span>
              </button>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
