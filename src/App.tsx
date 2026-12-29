import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  ArrowLeft,
  Bug,
  Code2,
  FileCode2,
  Globe,
  KeyRound,
  Link2,
  Lock,
  MailWarning,
  Menu,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { AiAssistant } from "./components/AiAssistant";
import { AccountProtectionHub } from "./components/AccountProtectionHub";
import { AuthModal } from "./components/AuthModal";
import { LanguagesHub } from "./components/LanguagesHub";
import { LearningHub } from "./components/LearningHub";
import { SecurityTools } from "./components/SecurityTools";
import { WebBuilderGuide } from "./components/WebBuilderGuide";
import { LEARNING_TRACKS, TRACK_IMAGES, type LearningTrack } from "./data/content";
import { PROGRAMMING_LANGUAGES } from "./data/languages";
import { auth, testFirestoreConnection } from "./lib/firebase";
import {
  addUserScan,
  ensureUserProfile,
  loadUserScans,
  updateUserProgress,
} from "./lib/firestoreService";
import type {
  AssistantMode,
  ScanHistoryItem,
  SectionId,
  ToolId,
  UserProgress,
} from "./types/app";
import {
  appendScanHistory,
  loadChecklistState,
  loadScanHistory,
  loadThemePreference,
  saveChecklistState,
  saveThemePreference,
} from "./utils/storage";

const NAV_ITEMS: Array<{ id: SectionId; label: string }> = [
  { id: "home", label: "الرئيسية" },
  { id: "languages", label: "لغات البرمجة" },
  { id: "web", label: "إنشاء ويب" },
  { id: "tools", label: "الأدوات" },
  { id: "assistant", label: "المساعد الذكي" },
];

const QUICK_TOOL_CARDS: Array<{
  id: ToolId;
  title: string;
  desc: string;
  meta: string;
  icon: typeof Lock;
}> = [
  {
    id: "password",
    title: "قوة وتسريب كلمات المرور",
    desc: "حساب الإنتروبيا وزمن الكسر وفحص تسريب عالمي عبر k-Anonymity دون إرسال كلمتك.",
    meta: "فحص محلي وآمن",
    icon: Lock,
  },
  {
    id: "headers",
    title: "فاحص رؤوس الأمان للمواقع",
    desc: "فحص HSTS وCSP وX-Frame-Options ورصد تسريب معلومات الخادم لأي موقع عام.",
    meta: "فحص مباشر من الخادم",
    icon: Globe,
  },
  {
    id: "url",
    title: "كاشف الروابط والتصيد",
    desc: "رصد الانتحال البصري والنطاقات الفرعية المضللة وامتدادات التصيد الشائعة.",
    meta: "تحليل فوري",
    icon: Link2,
  },
  {
    id: "code",
    title: "محلل الكود والثغرات",
    desc: "كشف ثغرات XSS وSQLi والأسرار المكتوبة بالكود مع مراجعة ذكية ونسخة مصححة.",
    meta: "ساكن وذكاء اصطناعي",
    icon: FileCode2,
  },
  {
    id: "secrets",
    title: "كاشف تسريب المفاتيح",
    desc: "افحص ملفات الإعدادات بحثاً عن مفاتيح AWS وGoogle وGitHub وStripe والمفاتيح الخاصة.",
    meta: "نتائج مقنّعة",
    icon: ShieldAlert,
  },
  {
    id: "phishing",
    title: "فاحص رسائل التصيد",
    desc: "يكشف أساليب الاستعجال وطلب رموز التحقق وانتحال الجهات الرسمية بالعربية والإنجليزية.",
    meta: "فوري وذكاء اصطناعي",
    icon: MailWarning,
  },
  {
    id: "prompt",
    title: "أمان أوامر الذكاء الاصطناعي",
    desc: "اكتشف محاولات Prompt Injection وكسر القيود وتوليد تعليمات نظام محصّنة.",
    meta: "أمن تطبيقات AI",
    icon: Sparkles,
  },
  {
    id: "generator",
    title: "مولد كلمات مرور ومفاتيح",
    desc: "توليد كلمات مرور وعبارات مرور ومفاتيح API بمولد تشفير عشوائي CSPRNG.",
    meta: "Web Crypto",
    icon: KeyRound,
  },
  {
    id: "jwt-crypto",
    title: "فاحص JWT والتشفير",
    desc: "تفكيك JWT وفحص صلاحيته وحساب بصمات SHA-256 وSHA-512 وترميز Base64.",
    meta: "أدوات مطوّرين",
    icon: ShieldCheck,
  },
  {
    id: "configs",
    title: "مولد إعدادات الأمان",
    desc: "أنشئ ترويسات CSP وNginx وExpress وملفات .gitignore و.env.example جاهزة.",
    meta: "حماية المشاريع",
    icon: FileCode2,
  },
  {
    id: "subnet",
    title: "حاسبة الشبكات IPv4/CIDR",
    desc: "احسب عنوان الشبكة والبث ونطاق الأجهزة وتصنيف العناوين الخاصة والعامة.",
    meta: "أساسيات الشبكات",
    icon: Globe,
  },
];

const AI_MODES_HOME: Array<{ mode: AssistantMode; title: string; desc: string; icon: typeof Code2 }> = [
  { mode: "tutor", title: "معلم برمجة", desc: "يشرح أي لغة برمجة بتمارين عملية", icon: Code2 },
  { mode: "web-builder", title: "باني مواقع", desc: "يكتب صفحات ويب عربية جاهزة", icon: Globe },
  { mode: "debugger", title: "مصحح أخطاء", desc: "يجد سبب الخطأ ويصلح الكود فوراً", icon: Bug },
  { mode: "ai-mentor", title: "خبير AI", desc: "هندسة أوامر وRAG وأمن النماذج", icon: Sparkles },
  { mode: "security", title: "أمن سيبراني", desc: "حماية الحسابات والمواقع والدفاع", icon: ShieldCheck },
];

const LOCAL_LANG_KEY = "madar_completed_languages_v1";

function loadLocalCompletedLangs(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_LANG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [section, setSection] = useState<SectionId>("home");
  const [activeTool, setActiveTool] = useState<ToolId>("password");
  const [initialTrack, setInitialTrack] = useState<LearningTrack["id"]>("programming");
  const [initialLangId, setInitialLangId] = useState<string>("python");
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | undefined>(undefined);
  const [pendingAiMode, setPendingAiMode] = useState<AssistantMode>("tutor");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [completedLanguages, setCompletedLanguages] = useState<string[]>(() => loadLocalCompletedLangs());
  const [completedChecklistIds, setCompletedChecklistIds] = useState<string[]>(() =>
    Object.entries(loadChecklistState())
      .filter(([, v]) => v)
      .map(([k]) => k),
  );
  const [history, setHistory] = useState<ScanHistoryItem[]>(() => loadScanHistory());
  const [theme, setTheme] = useState<"light" | "dark">(() => loadThemePreference());
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setUserProgress(null);
        setCompletedLanguages(loadLocalCompletedLangs());
        setCompletedChecklistIds(
          Object.entries(loadChecklistState())
            .filter(([, v]) => v)
            .map(([k]) => k),
        );
        setHistory(loadScanHistory());
        return;
      }

      ensureUserProfile(nextUser)
        .then((profile) => {
          if (profile) {
            setUserProgress(profile);
            setCompletedLanguages(profile.completedLanguageIds);
            setCompletedChecklistIds(profile.completedChecklistIds);
          }
        })
        .catch(() => {
          // keep local state gracefully
        });

      loadUserScans(nextUser)
        .then((scans) => {
          if (scans.length > 0) setHistory(scans);
        })
        .catch(() => {
          // ignore
        });
    });
    return unsub;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    saveThemePreference(theme);
  }, [theme]);

  const navigate = (next: SectionId) => {
    setSection(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openTool = (tool: ToolId) => {
    setActiveTool(tool);
    navigate("tools");
  };

  const openTrack = (track: LearningTrack["id"]) => {
    setInitialTrack(track);
    navigate("learn");
  };

  const askAi = (question: string, mode: AssistantMode = "tutor") => {
    setPendingAiMode(mode);
    setPendingAiPrompt(question);
    navigate("assistant");
  };

  const toggleLanguageCompleted = (langId: string) => {
    setCompletedLanguages((prev) => {
      const next = prev.includes(langId) ? prev.filter((id) => id !== langId) : [...prev, langId];
      try {
        localStorage.setItem(LOCAL_LANG_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (user?.emailVerified) {
        setUserProgress((p) => (p ? { ...p, completedLanguageIds: next } : p));
        void updateUserProgress(user, { completedLanguageIds: next }).catch(() => {});
      }
      return next;
    });
  };

  const toggleChecklistItem = (itemId: string) => {
    setCompletedChecklistIds((prev) => {
      const next = prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      const map: Record<string, boolean> = {};
      for (const id of next) map[id] = true;
      saveChecklistState(map);
      if (user?.emailVerified) {
        setUserProgress((p) => (p ? { ...p, completedChecklistIds: next } : p));
        void updateUserProgress(user, { completedChecklistIds: next }).catch(() => {});
      }
      return next;
    });
  };

  const handleRecordScan = (item: Omit<ScanHistoryItem, "id" | "timestamp">) => {
    const updated = appendScanHistory(item);
    setHistory(updated);
    if (user?.emailVerified) {
      void addUserScan(user, item).catch(() => {});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => navigate("home")}
            className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: "var(--font-display)" }}
          >
            مدار
          </button>

          {/* Zone 2: 5 concise single-line links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "border-blue-700 text-slate-900 font-semibold dark:border-sky-400 dark:text-white"
                      : "border-transparent hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Auth / Account) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                user
                  ? "bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700 inline-flex items-center gap-2"
                  : "bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500"
              }`}
            >
              {user ? (
                <>
                  <span className="w-5 h-5 rounded-full bg-blue-700 text-white flex items-center justify-center text-[10px] font-bold">
                    {(user.displayName || user.email || "م").slice(0, 1)}
                  </span>
                  <span className="max-w-[110px] truncate">
                    {user.displayName?.split(" ")[0] || "حسابي"}
                  </span>
                </>
              ) : (
                "تسجيل الدخول"
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="القائمة"
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`text-right px-3 py-2.5 text-sm rounded-lg cursor-pointer ${
                  section === item.id
                    ? "bg-blue-50 text-blue-800 font-semibold dark:bg-sky-950/40 dark:text-sky-300"
                    : "text-slate-700 dark:text-slate-300"
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigate("accounts")}
              className="text-right px-3 py-2.5 text-sm rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              حماية الحسابات
            </button>
            <button
              type="button"
              onClick={() => navigate("learn")}
              className="text-right px-3 py-2.5 text-sm rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              المسارات التعليمية
            </button>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {section === "home" && (
          <div className="space-y-20 pb-20">
            {/* High-Contrast Architectural Dark Hero Band */}
            <section className="bg-slate-950 text-white border-b border-slate-800">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                    <p className="text-xs font-medium text-sky-400">
                      منصة عربية شاملة · برمجة · إنشاء ويب · ذكاء اصطناعي · أمن سيبراني
                    </p>
                    <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.2] tracking-tight text-white">
                      تعلّم جميع لغات البرمجة وابنِ مواقعك واحمِ حساباتك من مكان واحد
                    </h1>
                    <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                      دليل عملي لـ 17 لغة برمجة، معمل مباشر لبناء وتجربة مواقع الويب، 9 أدوات فحص وكشف أمني حقيقية، وحماية متكاملة للحسابات مدعومة بمساعد ذكي متعدد الأوضاع.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => navigate("languages")}
                        className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>ابدأ تعلم البرمجة</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate("web")}
                        className="px-6 py-3 text-sm font-semibold text-white bg-slate-900 border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        معمل إنشاء الويب
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate("accounts")}
                        className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-white underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        دليل حماية الحسابات
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 min-h-[280px] sm:min-h-[380px]">
                    {!heroImgFailed ? (
                      <img
                        src={TRACK_IMAGES.hero}
                        alt="مختبر مدار للبرمجة والذكاء الاصطناعي والأمن السيبراني"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-slate-100">
                        <ShieldCheck className="w-12 h-12 text-sky-400 mb-3" />
                        <p className="text-sm font-semibold">مختبر مدار</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Stats Row */}
                <div className="mt-14 pt-8 border-t border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div>
                    <p className="text-3xl font-extrabold text-white tabular-nums">17</p>
                    <p className="text-xs text-slate-400 mt-1">لغة برمجة بأمثلة وخرائط تعلم</p>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-white tabular-nums">11</p>
                    <p className="text-xs text-slate-400 mt-1">أداة فحص وتشفير وشبكات وإعدادات</p>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-white tabular-nums">7</p>
                    <p className="text-xs text-slate-400 mt-1">أدلة لتأمين واتساب والتطبيقات</p>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-white tabular-nums">25</p>
                    <p className="text-xs text-slate-400 mt-1">خطوة عملية لحماية الحسابات</p>
                  </div>
                </div>
              </div>
            </section>

            {/* All Languages Quick Explorer */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">موسوعة المبرمج</p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                    جميع لغات البرمجة في مكان واحد
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("languages")}
                  className="text-sm font-semibold text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  تصفح الموسوعة الكاملة ←
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {PROGRAMMING_LANGUAGES.slice(0, 12).map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      setInitialLangId(lang.id);
                      navigate("languages");
                    }}
                    className="text-right p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-sky-500 transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: lang.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold font-mono text-slate-900 dark:text-white truncate" dir="ltr">
                        {lang.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {lang.arabicName}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* AI Studio 5 Modes Highlight */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="rounded-2xl bg-slate-900 dark:bg-slate-900 border border-slate-800 p-8 sm:p-10 text-white space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <p className="text-xs font-medium text-sky-400">المساعد الذكي المطوّر</p>
                    <h2 className="text-2xl sm:text-3xl font-extrabold">
                      5 خبراء متخصصين لمساعدتك فوراً مع حفظ المحادثات
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("assistant")}
                    className="w-fit px-5 py-2.5 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    افتح استوديو المساعد
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {AI_MODES_HOME.map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.mode}
                        type="button"
                        onClick={() => {
                          setPendingAiMode(m.mode);
                          navigate("assistant");
                        }}
                        className="text-right p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-sky-500 transition-colors space-y-2 cursor-pointer"
                      >
                        <Icon className="w-5 h-5 text-sky-400" />
                        <h3 className="text-sm font-bold text-white">{m.title}</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">{m.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Web Creation + Account Protection Split */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">معمل مباشر</p>
                  <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    كيفية إنشاء موقع ويب وتجربته مباشرة
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    دليل من 7 مراحل من التخطيط حتى النشر مع محرر HTML/CSS/JS حي ومعاينة فورية وإمكانية تحميل موقعك كملف index.html جاهز.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("web")}
                  className="w-fit px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  افتح معمل الويب
                </button>
              </div>

              <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">واتساب · تيليجرام · Meta · البنوك</p>
                  <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    حماية حسابات واتساب والتطبيقات اليومية
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    خطوات دقيقة لتفعيل التحقق بخطوتين وإخفاء IP في مكالمات واتساب وكشف الأجهزة المرتبطة، وأشهر حيل الاحتيال على 7 منصات مع قائمة فحص من 25 خطوة.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("accounts")}
                  className="w-fit px-5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  افتح دليل تأمين الحسابات
                </button>
              </div>
            </section>

            {/* Security Inspection Tools */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">المختبر الأمني</p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                    أدوات الفحص والكشف
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("tools")}
                  className="text-sm font-semibold text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  فتح جميع الأدوات ←
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {QUICK_TOOL_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => openTool(card.id)}
                      className="text-right p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-sky-500 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Icon className="w-5 h-5 text-blue-700 dark:text-sky-400" />
                          <span className="text-xs text-slate-500 dark:text-slate-400">{card.meta}</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">{card.title}</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
                      </div>
                      <span className="text-xs font-semibold text-blue-700 dark:text-sky-400">تشغيل الأداة ←</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Core Learning Tracks */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">المسارات المتخصصة</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  هندسة البرمجيات والذكاء الاصطناعي والأمن
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {LEARNING_TRACKS.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => openTrack(track.id)}
                    className="group text-right rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-sky-500 transition-colors flex flex-col cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <img
                        src={track.image}
                        alt={track.imageAlt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {track.shortTitle} · {track.lessons.length} دروس
                        </p>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{track.title}</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                          {track.description}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-blue-700 dark:text-sky-400 pt-2">
                        استعراض المسار ←
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {section === "languages" && (
          <LanguagesHub
            initialLanguageId={initialLangId}
            completedLanguageIds={completedLanguages}
            onToggleLanguageCompleted={toggleLanguageCompleted}
            onAskAi={(q) => askAi(q, "tutor")}
            onAuditCode={() => openTool("code")}
          />
        )}

        {section === "web" && (
          <WebBuilderGuide onAskAi={(q) => askAi(q, "web-builder")} />
        )}

        {section === "tools" && (
          <SecurityTools
            activeTool={activeTool}
            onSelectTool={setActiveTool}
            history={history}
            onRecordScan={handleRecordScan}
            onHistoryCleared={() => setHistory([])}
          />
        )}

        {section === "assistant" && (
          <AiAssistant
            user={user}
            initialMode={pendingAiMode}
            initialPrompt={pendingAiPrompt}
            onPromptConsumed={() => setPendingAiPrompt(undefined)}
            onRequestAuth={() => setAuthModalOpen(true)}
          />
        )}

        {section === "accounts" && (
          <AccountProtectionHub
            onOpenTool={openTool}
            externalCompletedIds={completedChecklistIds}
            onToggleExternal={toggleChecklistItem}
          />
        )}

        {section === "learn" && (
          <LearningHub initialTrack={initialTrack} onAskAi={(q) => askAi(q, "tutor")} />
        )}
      </main>

      {/* Footer with secondary quick links & theme switcher */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
            <span className="font-extrabold text-slate-900 dark:text-white text-sm">مدار</span>
            <button type="button" onClick={() => navigate("accounts")} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              حماية الحسابات
            </button>
            <button type="button" onClick={() => navigate("learn")} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              المسارات التعليمية
            </button>
            <button type="button" onClick={() => navigate("languages")} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              جميع لغات البرمجة
            </button>
            <button type="button" onClick={() => navigate("web")} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              معمل إنشاء الويب
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}</span>
          </button>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        user={user}
        progress={userProgress}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
