import { useEffect, useState } from "react";
import {
  ArrowLeft,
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
import { LearningHub } from "./components/LearningHub";
import { SecurityTools } from "./components/SecurityTools";
import { LEARNING_TRACKS, TRACK_IMAGES, type LearningTrack } from "./data/content";
import type { ScanHistoryItem, SectionId, ToolId } from "./types/app";
import {
  appendScanHistory,
  loadScanHistory,
  loadThemePreference,
  saveThemePreference,
} from "./utils/storage";

const NAV_ITEMS: Array<{ id: SectionId; label: string }> = [
  { id: "home", label: "الرئيسية" },
  { id: "tools", label: "أدوات الفحص" },
  { id: "assistant", label: "المساعد الذكي" },
  { id: "accounts", label: "حماية الحسابات" },
  { id: "learn", label: "المسارات" },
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
    title: "فحص قوة وتسريب كلمات المرور",
    desc: "حساب الإنتروبيا وزمن الكسر مع فحص تسريب عالمي عبر تقنية k-Anonymity دون إرسال كلمتك.",
    meta: "فحص محلي وآمن",
    icon: Lock,
  },
  {
    id: "headers",
    title: "فاحص رؤوس الأمان للمواقع",
    desc: "تحقق من تفعيل HSTS وCSP وX-Frame-Options ورصد تسريب معلومات الخادم لأي موقع عام.",
    meta: "فحص مباشر من الخادم",
    icon: Globe,
  },
  {
    id: "url",
    title: "كاشف الروابط المشبوهة والتصيد",
    desc: "رصد الانتحال البصري، النطاقات الفرعية المضللة، روابط IP، وامتدادات التصيد الشائعة.",
    meta: "تحليل فوري",
    icon: Link2,
  },
  {
    id: "code",
    title: "محلل الكود واكتشاف الثغرات",
    desc: "كشف فوري لثغرات XSS وSQLi والأسرار المكتوبة بالكود مع مراجعة ذكية واقتراح نسخة آمنة.",
    meta: "ساكن وذكاء اصطناعي",
    icon: FileCode2,
  },
  {
    id: "secrets",
    title: "كاشف تسريب المفاتيح والأسرار",
    desc: "افحص ملفات الإعدادات بحثاً عن مفاتيح AWS وGoogle وGitHub وStripe والمفاتيح الخاصة.",
    meta: "يعرض نتائج مقنّعة",
    icon: ShieldAlert,
  },
  {
    id: "phishing",
    title: "فاحص رسائل التصيد والاحتيال",
    desc: "يكشف أساليب الاستعجال وطلب رموز التحقق وانتحال الجهات الرسمية في الرسائل العربية والإنجليزية.",
    meta: "فوري وذكاء اصطناعي",
    icon: MailWarning,
  },
  {
    id: "prompt",
    title: "فاحص أمان أوامر الذكاء الاصطناعي",
    desc: "اكتشف محاولات Prompt Injection وكسر القيود وتوليد نسخة محصّنة من تعليمات النظام.",
    meta: "أمن تطبيقات AI",
    icon: Sparkles,
  },
  {
    id: "generator",
    title: "مولد كلمات مرور ومفاتيح مشفّرة",
    desc: "توليد كلمات مرور وعبارات مرور ومفاتيح API باستخدام مولد التشفير العشوائي CSPRNG.",
    meta: "Web Crypto",
    icon: KeyRound,
  },
  {
    id: "jwt-crypto",
    title: "فاحص JWT والتجزئة والترميز",
    desc: "تفكيك رموز JWT وفحص صلاحيتها وخوارزميتها وحساب بصمات SHA-256 وSHA-512 وBase64.",
    meta: "أدوات مطوّرين",
    icon: ShieldCheck,
  },
];

export default function App() {
  const [section, setSection] = useState<SectionId>("home");
  const [activeTool, setActiveTool] = useState<ToolId>("password");
  const [initialTrack, setInitialTrack] = useState<LearningTrack["id"]>("programming");
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [history, setHistory] = useState<ScanHistoryItem[]>(() => loadScanHistory());
  const [theme, setTheme] = useState<"light" | "dark">(() => loadThemePreference());
  const [heroImgFailed, setHeroImgFailed] = useState(false);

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

  const askAi = (question: string) => {
    setPendingAiPrompt(question);
    navigate("assistant");
  };

  const handleRecordScan = (item: Omit<ScanHistoryItem, "id" | "timestamp">) => {
    const updated = appendScanHistory(item);
    setHistory(updated);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => navigate("home")}
            className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: "var(--font-display)" }}
          >
            مدار
          </button>

          {/* Zone 2: 5 clean single-line text nav links */}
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

          {/* Zone 3: 1 primary CTA (+ mobile menu button on small viewports only) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openTool("password")}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ابدأ الفحص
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

        {/* Mobile navigation drawer */}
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
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {section === "home" && (
          <div className="space-y-20 pb-20">
            {/* Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    منصة عربية موحدة · برمجة · ذكاء اصطناعي · أمن سيبراني
                  </p>
                  <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white leading-[1.2] tracking-tight">
                    تعلّم التقنية الحديثة وافحص أمان كودك وحساباتك في مكان واحد
                  </h1>
                  <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    مجموعة عملية من أدوات الفحص والكشف الحقيقية، ومسارات تعليمية منظمة في البرمجة والذكاء الاصطناعي والأمن السيبراني، مع دليل تفاعلي لحماية حساباتك ومساعد ذكي للإجابة الفورية.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => openTool("password")}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>استكشف أدوات الفحص</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate("accounts")}
                      className="px-6 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      دليل حماية الحسابات
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 min-h-[280px] sm:min-h-[360px]">
                  {!heroImgFailed ? (
                    <img
                      src={TRACK_IMAGES.hero}
                      alt="مكتب هندسة برمجيات وأمن سيبراني حديث يعرض مخططات شبكات مجردة"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-800 to-slate-950 text-slate-100">
                      <ShieldCheck className="w-12 h-12 text-sky-400 mb-3" />
                      <p className="text-sm font-semibold">مختبر مدار للبرمجة والأمن السيبراني</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Clean full-width capability summary row */}
              <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-slate-200 dark:border-slate-800 py-6">
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">9</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">أدوات فحص وتشفير وكشف حقيقية</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">3</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">مسارات تعليمية متكاملة مع كود</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">19</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">خطوة عملية لحماية الحسابات</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-white">k-Anonymity</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">فحص تسريب بدون إرسال كلمة المرور</p>
                </div>
              </div>
            </section>

            {/* Inspection & Detection Tools Overview */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">المختبر العملي</p>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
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
                      className="text-right p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-sky-500 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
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

            {/* Three Core Learning Tracks */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">المعرفة والتطبيق</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  المسارات التعليمية الرئيسية
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {LEARNING_TRACKS.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => openTrack(track.id)}
                    className="group text-right rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-sky-500 transition-colors flex flex-col cursor-pointer"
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
                        ابدأ التعلم ←
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Account Protection & AI Assistant Split Callout */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">حماية الحسابات</p>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                      دليل عملي تفاعلي لتأمين حساباتك وأجهزتك
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      قائمة فحص شاملة تغطي كلمات المرور والمصادقة الثنائية ومفاتيح المرور (Passkeys) والشبكات، بالإضافة إلى خطوات الطوارئ عند الاشتباه في اختراق.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("accounts")}
                    className="w-fit px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors cursor-pointer"
                  >
                    افتح قائمة الحماية
                  </button>
                </div>

                <div className="p-8 rounded-xl bg-slate-900 text-white border border-slate-800 flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400">المساعد الذكي</p>
                    <h3 className="text-2xl font-bold">
                      اسأل في البرمجة والذكاء الاصطناعي والأمن الدفاعي
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      احصل على شروحات مبسطة باللغة العربية، مراجعات أمان للأكواد، وإرشادات عملية لبناء تطبيقات محمية خطوة بخطوة.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("assistant")}
                    className="w-fit px-5 py-2.5 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    ابدأ المحادثة الآن
                  </button>
                </div>
              </div>
            </section>
          </div>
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
            initialPrompt={pendingAiPrompt}
            onPromptConsumed={() => setPendingAiPrompt(undefined)}
          />
        )}

        {section === "accounts" && <AccountProtectionHub onOpenTool={openTool} />}

        {section === "learn" && <LearningHub initialTrack={initialTrack} onAskAi={askAi} />}
      </main>

      {/* Quiet Footer with Theme Toggle */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-slate-800 dark:text-slate-200">مدار</span>
            <span aria-hidden="true">·</span>
            <span>منصة تعليمية وأدوات دفاعية للبرمجة والذكاء الاصطناعي والأمن السيبراني</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
            >
              {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
