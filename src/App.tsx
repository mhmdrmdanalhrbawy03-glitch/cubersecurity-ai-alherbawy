import { Suspense, lazy, useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  ArrowLeft,
  BookOpen,
  Braces,
  Bug,
  Code2,
  FileCode2,
  Globe,
  KeyRound,
  Layers,
  Link2,
  Lock,
  MailWarning,
  Menu,
  MessageCircleHeart,
  Moon,
  Regex,
  ScanSearch,
  ScrollText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Target,
  TerminalSquare,
} from "lucide-react";
import { AuthModal } from "./components/AuthModal";
import { CommandPalette } from "./components/CommandPalette";
import { SiteMenuDrawer } from "./components/SiteMenuDrawer";
import { BRAND_IMAGES, LEARNING_TRACKS, TRACK_IMAGES, type LearningTrack } from "./data/content";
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

const AboutPages = lazy(() => import("./components/AboutPages").then((m) => ({ default: m.AboutPages })));
const AiAssistant = lazy(() => import("./components/AiAssistant").then((m) => ({ default: m.AiAssistant })));
const AccountProtectionHub = lazy(() =>
  import("./components/AccountProtectionHub").then((m) => ({ default: m.AccountProtectionHub })),
);
const Academy36Hub = lazy(() =>
  import("./components/AwarenessAcademyHub").then((m) => ({ default: m.Academy36Hub })),
);
const AwarenessHub = lazy(() =>
  import("./components/AwarenessAcademyHub").then((m) => ({ default: m.AwarenessHub })),
);
const CodeStudio = lazy(() => import("./components/CodeStudio").then((m) => ({ default: m.CodeStudio })));
const FindPhoneHub = lazy(() => import("./components/DeviceSafetyHub").then((m) => ({ default: m.FindPhoneHub })));
const FormataHub = lazy(() => import("./components/DeviceSafetyHub").then((m) => ({ default: m.FormataHub })));
const HemayaHub = lazy(() => import("./components/HemayaHub").then((m) => ({ default: m.HemayaHub })));
const LanguagesHub = lazy(() => import("./components/LanguagesHub").then((m) => ({ default: m.LanguagesHub })));
const LearningHub = lazy(() => import("./components/LearningHub").then((m) => ({ default: m.LearningHub })));
const SecurityTools = lazy(() => import("./components/SecurityTools").then((m) => ({ default: m.SecurityTools })));
const WebBuilderGuide = lazy(() =>
  import("./components/WebBuilderGuide").then((m) => ({ default: m.WebBuilderGuide })),
);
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
  { id: "ide", label: "محرر الأكواد" },
  { id: "languages", label: "لغات البرمجة" },
  { id: "tools", label: "الأدوات" },
  { id: "assistant", label: "المساعد الذكي" },
];

type HomeToolFilter = "all" | "security" | "dev" | "media-phone";

const QUICK_TOOL_CARDS: Array<{
  id: ToolId;
  title: string;
  desc: string;
  meta: string;
  group: Exclude<HomeToolFilter, "all">;
  icon: typeof Lock;
}> = [
  {
    id: "password",
    title: "قوة وتسريب كلمات المرور",
    desc: "حساب الإنتروبيا وزمن الكسر وفحص تسريب عالمي عبر k-Anonymity دون إرسال كلمتك.",
    meta: "فحص محلي وآمن",
    group: "security",
    icon: Lock,
  },
  {
    id: "headers",
    title: "فاحص رؤوس الأمان للمواقع",
    desc: "فحص HSTS وCSP وX-Frame-Options ورصد تسريب معلومات الخادم لأي موقع عام.",
    meta: "فحص مباشر من الخادم",
    group: "security",
    icon: Globe,
  },
  {
    id: "url",
    title: "كاشف الروابط والتصيد",
    desc: "رصد الانتحال البصري والنطاقات الفرعية المضللة وامتدادات التصيد الشائعة.",
    meta: "تحليل فوري",
    group: "security",
    icon: Link2,
  },
  {
    id: "code",
    title: "محلل الكود والثغرات",
    desc: "كشف ثغرات XSS وSQLi والأسرار المكتوبة بالكود مع مراجعة ذكية ونسخة مصححة.",
    meta: "ساكن وذكاء اصطناعي",
    group: "security",
    icon: FileCode2,
  },
  {
    id: "secrets",
    title: "كاشف تسريب المفاتيح",
    desc: "افحص ملفات الإعدادات بحثاً عن مفاتيح AWS وGoogle وGitHub وStripe والمفاتيح الخاصة.",
    meta: "نتائج مقنّعة",
    group: "security",
    icon: ShieldAlert,
  },
  {
    id: "phishing",
    title: "فاحص رسائل التصيد",
    desc: "يكشف أساليب الاستعجال وطلب رموز التحقق وانتحال الجهات الرسمية بالعربية والإنجليزية.",
    meta: "فوري وذكاء اصطناعي",
    group: "security",
    icon: MailWarning,
  },
  {
    id: "prompt",
    title: "أمان أوامر الذكاء الاصطناعي",
    desc: "اكتشف محاولات Prompt Injection وكسر القيود وتوليد تعليمات نظام محصّنة.",
    meta: "أمن تطبيقات AI",
    group: "security",
    icon: Sparkles,
  },
  {
    id: "generator",
    title: "مولد كلمات مرور ومفاتيح",
    desc: "توليد كلمات مرور وعبارات مرور ومفاتيح API بمولد تشفير عشوائي CSPRNG.",
    meta: "Web Crypto",
    group: "security",
    icon: KeyRound,
  },
  {
    id: "jwt-crypto",
    title: "فاحص JWT والتشفير",
    desc: "تفكيك JWT وفحص صلاحيته وحساب بصمات SHA-256 وSHA-512 وترميز Base64.",
    meta: "أدوات مطوّرين",
    group: "dev",
    icon: ShieldCheck,
  },
  {
    id: "configs",
    title: "مولد إعدادات الأمان",
    desc: "أنشئ ترويسات CSP وNginx وExpress وملفات .gitignore و.env.example جاهزة.",
    meta: "حماية المشاريع",
    group: "dev",
    icon: FileCode2,
  },
  {
    id: "subnet",
    title: "حاسبة الشبكات IPv4/CIDR",
    desc: "احسب عنوان الشبكة والبث ونطاق الأجهزة وتصنيف العناوين الخاصة والعامة.",
    meta: "أساسيات الشبكات",
    group: "dev",
    icon: Globe,
  },
  {
    id: "regex",
    title: "مختبر التعبيرات النمطية Regex",
    desc: "اختبر أنماط Regex مباشرة مع تلوين التطابقات وتحذير ReDoS وقوالب جاهزة.",
    meta: "أداة مطوّرين",
    group: "dev",
    icon: Regex,
  },
  {
    id: "json-diff",
    title: "منسق JSON ومقارنة Diff",
    desc: "نسّق واضغط JSON وحوّله إلى TypeScript Interface وقارن الكود سطراً بسطر.",
    meta: "إنتاجية البرمجة",
    group: "dev",
    icon: Braces,
  },
  {
    id: "cron-chmod",
    title: "صلاحيات chmod وجدول Cron",
    desc: "احسب صلاحيات Linux مع تحذير 777 وحلّل تعبيرات Cron بالعربية.",
    meta: "إدارة الأنظمة",
    group: "dev",
    icon: TerminalSquare,
  },
  {
    id: "http-ports",
    title: "مرجع HTTP والمنافذ الأمنية",
    desc: "دليل بحث سريع لأكواد حالة HTTP وأشهر منافذ TCP/UDP وتأمينها.",
    meta: "مرجع الشبكات",
    group: "dev",
    icon: BookOpen,
  },
  {
    id: "log-analyzer",
    title: "محلل سجلات الأمان",
    desc: "ارصد هجمات التخمين وSQLi وXSS وفحص الملفات الحساسة داخل سجلات Nginx/Apache.",
    meta: "تحليل دفاعي",
    group: "security",
    icon: ScrollText,
  },
  {
    id: "image-forensics",
    title: "كاشف الصور المولّدة والفبركة",
    desc: "افحص البيانات الوصفية AI/EXIF وخريطة ELA محلياً دون رفع الصورة لأي خادم.",
    meta: "فحص محلي 100%",
    group: "media-phone",
    icon: ScanSearch,
  },
  {
    id: "phone-codes",
    title: "أكواد الهواتف الآمنة",
    desc: "دليل أكواد الفحص (*#06# و*#21#) وإلغاء تحويل المكالمات (##002#) بأمان.",
    meta: "حماية الهاتف",
    group: "media-phone",
    icon: Smartphone,
  },
];

const AI_MODES_HOME: Array<{ mode: AssistantMode; title: string; desc: string; icon: typeof Code2 }> = [
  { mode: "hemaya", title: "مساعد حماية", desc: "دعم سري وهادئ لمواقف الابتزاز", icon: MessageCircleHeart },
  { mode: "formata", title: "مساعد الفرمطة", desc: "حماية البيانات والنسخ والاسترداد", icon: Smartphone },
  { mode: "tutor", title: "معلم برمجة", desc: "يشرح أي لغة بتمارين عملية", icon: Code2 },
  { mode: "web-builder", title: "باني مواقع", desc: "يكتب صفحات ويب عربية جاهزة", icon: Globe },
  { mode: "debugger", title: "مصحح أخطاء", desc: "يجد سبب الخطأ ويصلح الكود", icon: Bug },
  { mode: "architect", title: "مهندس أنظمة", desc: "تصميم قواعد بيانات وAPIs", icon: Layers },
  { mode: "ai-mentor", title: "خبير AI", desc: "هندسة أوامر وRAG وأمن النماذج", icon: Sparkles },
  { mode: "security", title: "أمن سيبراني", desc: "حماية الحسابات والمواقع", icon: ShieldCheck },
  { mode: "ctf-coach", title: "مدرّب أمان دفاعي", desc: "OWASP وتحليل السجلات والتشفير", icon: Target },
];

const LOCAL_LANG_KEY = "madar_completed_languages_v1";
const LOCAL_COURSE36_KEY = "madar_cyber36_completed_v1";

function loadLocalCount(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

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
  const [incomingIdeCode, setIncomingIdeCode] = useState<{ code: string; lang: string; nonce: number } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [course36DoneCount, setCourse36DoneCount] = useState<number>(() => loadLocalCount(LOCAL_COURSE36_KEY));
  const [hemayaTab, setHemayaTab] = useState<"overview" | "emergency" | "removal" | "threats" | "faq" | "report">("overview");
  const [awarenessTab, setAwarenessTab] = useState<"simulator" | "whatsapp" | "radar">("simulator");
  const [aboutTab, setAboutTab] = useState<"about" | "privacy" | "terms">("about");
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
  const [homeToolFilter, setHomeToolFilter] = useState<HomeToolFilter>("all");
  const filteredHomeTools =
    homeToolFilter === "all" ? QUICK_TOOL_CARDS : QUICK_TOOL_CARDS.filter((c) => c.group === homeToolFilter);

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

  // Global Ctrl+K / Cmd+K quick launcher
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Refresh local Academy 36 progress when returning to Home
  useEffect(() => {
    if (section === "home") {
      setCourse36DoneCount(loadLocalCount(LOCAL_COURSE36_KEY));
    }
  }, [section]);

  const navigate = (next: SectionId) => {
    setSection(next);
    setDrawerOpen(false);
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

  const openCodeInIde = (code: string, lang: string) => {
    setIncomingIdeCode({ code, lang, nonce: Date.now() });
    navigate("ide");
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
          {/* Zone 1: Brand icon & wordmark */}
          <button
            type="button"
            onClick={() => navigate("home")}
            className="inline-flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <img
              src={BRAND_IMAGES.icon}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-800 shrink-0"
            />
            <span>مدار</span>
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
              onClick={() => setDrawerOpen(true)}
              aria-label="أقسام الموقع"
              title="أقسام الموقع"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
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
                      محرر أكواد متكامل يشبه VS Code مع مساعد مدمج ومعاينة حية، موسوعة لـ 17 لغة برمجة، 18 أداة برمجية وأمنية، وحماية شاملة لواتساب والحسابات.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => navigate("ide")}
                        className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>افتح محرر الأكواد</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate("assistant")}
                        className="px-6 py-3 text-sm font-semibold text-white bg-slate-900 border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        المساعد الذكي المطوّر
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate("accounts")}
                        className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-white underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        حماية واتساب والحسابات
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(true)}
                      className="mt-1 w-full max-w-md flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 hover:border-sky-500 text-xs text-slate-300 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Search className="w-4 h-4 text-sky-400 shrink-0" />
                        <span className="truncate">ابحث في المنصة: أداة، لغة برمجة، حماية، أو مساعد ذكي...</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0" dir="ltr">Ctrl+K</span>
                    </button>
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
                    <p className="text-3xl font-extrabold text-white tabular-nums">36</p>
                    <p className="text-xs text-slate-400 mt-1">درساً في أكاديمية الأمن السيبراني</p>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-white tabular-nums">18</p>
                    <p className="text-xs text-slate-400 mt-1">أداة فحص وبرمجة وكشف صور</p>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-white tabular-nums">9</p>
                    <p className="text-xs text-slate-400 mt-1">خبراء AI (حماية، فرمتة، برمجة)</p>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-white tabular-nums">17</p>
                    <p className="text-xs text-slate-400 mt-1">لغة برمجة مع محرر VS Code</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Safety & Awareness Highlight Strip */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => {
                  setHemayaTab("overview");
                  navigate("hemaya");
                }}
                className="text-right p-5 rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 hover:border-red-500 transition-colors space-y-2 cursor-pointer"
              >
                <p className="text-xs font-semibold text-red-600 dark:text-red-400">دعم سري وفوري</p>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">قسم «حماية»</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  StopNCII وTake It Down، 8 أنواع تهديدات، خطة الطوارئ والإبلاغ الرسمي.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate("find-phone")}
                className="text-right p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-sky-500 transition-colors space-y-2 cursor-pointer"
              >
                <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">أندرويد · سامسونج · آيفون</p>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">مركز العثور على الهاتف</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  روابط التتبع الرسمية، فحص رقم IMEI (Luhn)، وأكواد الهواتف الآمنة.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate("formata")}
                className="text-right p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-sky-500 transition-colors space-y-2 cursor-pointer"
              >
                <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">الوعي وحماية البيانات</p>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">قسم «الفرمطة»</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  حقيقة «اللينك اللي بيفرمت»، الفرمطة عن بُعد، التأمين والاسترداد.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate("academy")}
                className="text-right p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-sky-500 transition-colors space-y-2 cursor-pointer"
              >
                <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">أكاديمية الأمن السيبراني</p>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">الدورة الكاملة (36 درساً)</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  6 وحدات عملية مع المحاكاة التفاعلية ومشاكل واتساب ورادار التهديدات.
                </p>
              </button>
            </section>

            {/* Real User Progress Strip */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">تقدّمك الفعلي على المنصة</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {user?.emailVerified ? "متزامن مع حسابك السحابي" : "محفوظ محلياً على جهازك — سجّل دخولك للمزامنة السحابية"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    الانتقال السريع (Ctrl+K) ←
                  </button>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <button
                    type="button"
                    onClick={() => navigate("academy")}
                    className="text-right p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-600 transition-colors space-y-2 cursor-pointer"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">أكاديمية الأمن السيبراني</p>
                    <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {course36DoneCount} / 36
                    </p>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-700 dark:bg-sky-500 transition-all"
                        style={{ width: `${Math.min(100, Math.round((course36DoneCount / 36) * 100))}%` }}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("languages")}
                    className="text-right p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-600 transition-colors space-y-2 cursor-pointer"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">لغات البرمجة المكتملة</p>
                    <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {completedLanguages.length} / {PROGRAMMING_LANGUAGES.length}
                    </p>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-700 dark:bg-sky-500 transition-all"
                        style={{
                          width: `${Math.min(100, Math.round((completedLanguages.length / PROGRAMMING_LANGUAGES.length) * 100))}%`,
                        }}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate("accounts")}
                    className="text-right p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-600 transition-colors space-y-2 cursor-pointer"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">قائمة حماية الحسابات</p>
                    <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {completedChecklistIds.length} / 25
                    </p>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                        style={{ width: `${Math.min(100, Math.round((completedChecklistIds.length / 25) * 100))}%` }}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openTool("history")}
                    className="text-right p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-600 transition-colors space-y-2 cursor-pointer"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">سجل الفحوصات المحفوظة</p>
                    <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {history.length}
                    </p>
                    <p className="text-[11px] font-semibold text-blue-700 dark:text-sky-400">عرض السجل ←</p>
                  </button>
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

            {/* AI Studio 9 Modes Highlight */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="rounded-2xl bg-slate-900 dark:bg-slate-900 border border-slate-800 p-8 sm:p-10 text-white space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <p className="text-xs font-medium text-sky-400">المساعد الذكي المطوّر</p>
                    <h2 className="text-2xl sm:text-3xl font-extrabold">
                      9 خبراء متخصصين ببث مباشر فوري وربط مع محرر الأكواد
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

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                    أدوات الفحص والكشف ({QUICK_TOOL_CARDS.length})
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    {(
                      [
                        ["all", "الكل"],
                        ["security", "أمن وحماية"],
                        ["dev", "برمجة ومطورين"],
                        ["media-phone", "صور وهواتف"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setHomeToolFilter(id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          homeToolFilter === id
                            ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("tools")}
                    className="text-sm font-semibold text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    فتح المختبر ←
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredHomeTools.map((card) => {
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

        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-3">
              <div className="w-8 h-8 mx-auto rounded-full border-2 border-slate-300 border-t-blue-700 dark:border-slate-700 dark:border-t-sky-400 animate-spin" />
              <p className="text-sm text-slate-500 dark:text-slate-400">جاري تحميل القسم...</p>
            </div>
          }
        >
          {section === "hemaya" && (
            <HemayaHub
              key={hemayaTab}
              initialTab={hemayaTab}
              onOpenAiHemaya={(q) => askAi(q || "أريد مساعدة سرية وهادئة في موقف ابتزاز إلكتروني.", "hemaya")}
              onOpenImageLab={() => openTool("image-forensics")}
              onOpenAccountProtection={() => navigate("accounts")}
            />
          )}

          {section === "find-phone" && <FindPhoneHub />}

          {section === "formata" && (
            <FormataHub
              onOpenAiFormata={(q) => askAi(q || "أريد فهم الفرمطة وحماية بياناتي من المسح.", "formata")}
            />
          )}

          {section === "academy" && (
            <Academy36Hub onAskAi={(q) => askAi(q, "security")} />
          )}

          {section === "awareness" && (
            <AwarenessHub key={awarenessTab} initialTab={awarenessTab} />
          )}

          {section === "about" && (
            <AboutPages key={aboutTab} initialTab={aboutTab} />
          )}

          {section === "ide" && (
            <CodeStudio
              incomingCode={incomingIdeCode}
              onIncomingConsumed={() => setIncomingIdeCode(null)}
              onOpenWebGuide={() => navigate("web")}
            />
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
              onOpenCodeInIde={openCodeInIde}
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
        </Suspense>
      </main>

      {/* Footer with secondary quick links & theme switcher */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
              <span className="inline-flex items-center gap-2 font-extrabold text-slate-900 dark:text-white text-sm">
                <img
                  src={BRAND_IMAGES.icon}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-md object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                />
                <span>مدار</span>
              </span>
              <button type="button" onClick={() => { setHemayaTab("overview"); navigate("hemaya"); }} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                حماية
              </button>
              <button type="button" onClick={() => navigate("find-phone")} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                العثور على الهاتف
              </button>
              <button type="button" onClick={() => navigate("formata")} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                الفرمطة
              </button>
              <button type="button" onClick={() => navigate("academy")} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                الأكاديمية (36 درساً)
              </button>
              <button type="button" onClick={() => { setAboutTab("about"); navigate("about"); }} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                من نحن
              </button>
              <button type="button" onClick={() => { setAboutTab("privacy"); navigate("about"); }} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                الخصوصية
              </button>
              <button type="button" onClick={() => { setAboutTab("terms"); navigate("about"); }} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                الشروط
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

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 text-center">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              برعاية وتطوير محمد رمضان الحرباوي
            </p>
          </div>
        </div>
      </footer>

      <SiteMenuDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigate}
        onOpenTool={openTool}
        onOpenAiMode={(m) => {
          setPendingAiMode(m);
          navigate("assistant");
        }}
        onOpenHemayaTab={(t) => {
          setHemayaTab(t);
          navigate("hemaya");
        }}
        onOpenAwarenessTab={(t) => {
          setAwarenessTab(t);
          navigate("awareness");
        }}
        onOpenAboutTab={(t) => {
          setAboutTab(t);
          navigate("about");
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onOpenTool={openTool}
        onOpenLanguage={(langId) => {
          setInitialLangId(langId);
          navigate("languages");
        }}
        onOpenAiMode={(m) => {
          setPendingAiMode(m);
          navigate("assistant");
        }}
        onOpenHemayaTab={(t) => {
          setHemayaTab(t);
          navigate("hemaya");
        }}
        onOpenAwarenessTab={(t) => {
          setAwarenessTab(t);
          navigate("awareness");
        }}
      />

      <AuthModal
        open={authModalOpen}
        user={user}
        progress={userProgress}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
