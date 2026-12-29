import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Search, X } from "lucide-react";
import { PROGRAMMING_LANGUAGES } from "../data/languages";
import type { AssistantMode, SectionId, ToolId } from "../types/app";

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  hint: string;
  keywords: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: SectionId) => void;
  onOpenTool: (tool: ToolId) => void;
  onOpenLanguage: (langId: string) => void;
  onOpenAiMode: (mode: AssistantMode) => void;
  onOpenHemayaTab: (tab: "overview" | "emergency" | "removal" | "threats" | "faq" | "report") => void;
  onOpenAwarenessTab: (tab: "simulator" | "whatsapp" | "radar") => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onOpenTool,
  onOpenLanguage,
  onOpenAiMode,
  onOpenHemayaTab,
  onOpenAwarenessTab,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const base: PaletteItem[] = [
      { id: "sec-home", group: "أقسام رئيسية", title: "الصفحة الرئيسية", hint: "مدار", keywords: "home بداية", onSelect: () => onNavigate("home") },
      { id: "sec-ide", group: "أقسام رئيسية", title: "محرر الأكواد (مدار Studio)", hint: "VS Code", keywords: "code ide editor معاينة", onSelect: () => onNavigate("ide") },
      { id: "sec-web", group: "أقسام رئيسية", title: "إنشاء مواقع الويب (7 مراحل)", hint: "معمل حي", keywords: "html css js web", onSelect: () => onNavigate("web") },
      { id: "sec-accounts", group: "حماية وأمان", title: "حماية واتساب والحسابات (25 خطوة)", hint: "7 منصات", keywords: "whatsapp telegram meta google", onSelect: () => onNavigate("accounts") },
      { id: "sec-hemaya", group: "حماية وأمان", title: "قسم «حماية» — مكافحة الابتزاز", hint: "دعم سري", keywords: "ابتزاز تهديد صور", onSelect: () => onOpenHemayaTab("overview") },
      { id: "sec-emergency", group: "حماية وأمان", title: "محتاج مساعدة الآن (طوارئ)", hint: "فوري", keywords: "خطر طوارئ ابتزاز", onSelect: () => onOpenHemayaTab("emergency") },
      { id: "sec-removal", group: "حماية وأمان", title: "أدوات إزالة الصور (StopNCII / Take It Down)", hint: "8 منصات", keywords: "صور خاصة ازالة", onSelect: () => onOpenHemayaTab("removal") },
      { id: "sec-report", group: "حماية وأمان", title: "الإبلاغ الرسمي والأرقام الساخنة", hint: "108 / 16000", keywords: "بلاغ شرطة مباحث", onSelect: () => onOpenHemayaTab("report") },
      { id: "sec-find-phone", group: "حماية وأمان", title: "مركز العثور على الهاتف وفحص IMEI", hint: "أندرويد · آيفون", keywords: "سرقة ضياع تتبع imei", onSelect: () => onNavigate("find-phone") },
      { id: "sec-formata", group: "حماية وأمان", title: "قسم «الفرمطة» وحقيقة اللينك اللي بيفرمت", hint: "دليل شامل", keywords: "فرمتة مسح نسخ احتياطي", onSelect: () => onNavigate("formata") },
      { id: "sec-academy", group: "تعلّم وتوعية", title: "أكاديمية الأمن السيبراني (36 درساً)", hint: "6 وحدات", keywords: "دورة كورس شهادة", onSelect: () => onNavigate("academy") },
      { id: "sec-sim", group: "تعلّم وتوعية", title: "المحاكاة التفاعلية للهندسة الاجتماعية", hint: "8 مواقف", keywords: "اختبار تصيد خداع", onSelect: () => onOpenAwarenessTab("simulator") },
      { id: "sec-wa", group: "تعلّم وتوعية", title: "مشاكل واتساب وحلولها", hint: "8 حالات", keywords: "واتس حظر استرجاع", onSelect: () => onOpenAwarenessTab("whatsapp") },
      { id: "sec-radar", group: "تعلّم وتوعية", title: "رادار التهديدات والتوعية", hint: "أساليب نصب", keywords: "تحذير احتيال", onSelect: () => onOpenAwarenessTab("radar") },

      // AI Modes
      { id: "ai-hemaya", group: "المساعد الذكي (9 خبراء)", title: "مساعد حماية (شات)", hint: "دعم سري", keywords: "ابتزاز تهديد ai", onSelect: () => onOpenAiMode("hemaya") },
      { id: "ai-formata", group: "المساعد الذكي (9 خبراء)", title: "مساعد الفرمطة (شات)", hint: "حماية بيانات", keywords: "فرمتة مسح ai", onSelect: () => onOpenAiMode("formata") },
      { id: "ai-tutor", group: "المساعد الذكي (9 خبراء)", title: "معلم برمجة", hint: "AI", keywords: "شرح لغات كود", onSelect: () => onOpenAiMode("tutor") },
      { id: "ai-web", group: "المساعد الذكي (9 خبراء)", title: "باني مواقع", hint: "AI", keywords: "صفحة هبوط html react", onSelect: () => onOpenAiMode("web-builder") },
      { id: "ai-debug", group: "المساعد الذكي (9 خبراء)", title: "مصحح أخطاء", hint: "AI", keywords: "bug fix error", onSelect: () => onOpenAiMode("debugger") },
      { id: "ai-arch", group: "المساعد الذكي (9 خبراء)", title: "مهندس أنظمة", hint: "AI", keywords: "database api architecture", onSelect: () => onOpenAiMode("architect") },
      { id: "ai-mentor", group: "المساعد الذكي (9 خبراء)", title: "خبير AI وRAG", hint: "AI", keywords: "prompt llm", onSelect: () => onOpenAiMode("ai-mentor") },
      { id: "ai-sec", group: "المساعد الذكي (9 خبراء)", title: "خبير أمن سيبراني", hint: "AI", keywords: "security defense", onSelect: () => onOpenAiMode("security") },
      { id: "ai-ctf", group: "المساعد الذكي (9 خبراء)", title: "مدرّب أمان دفاعي", hint: "AI", keywords: "owasp logs ctf", onSelect: () => onOpenAiMode("ctf-coach") },

      // Tools (18)
      { id: "t-password", group: "الأدوات (18)", title: "قوة وتسريب كلمات المرور", hint: "k-Anonymity", keywords: "password breach باسورد", onSelect: () => onOpenTool("password") },
      { id: "t-headers", group: "الأدوات (18)", title: "فاحص رؤوس الأمان للمواقع", hint: "HSTS · CSP", keywords: "headers site موقع", onSelect: () => onOpenTool("headers") },
      { id: "t-url", group: "الأدوات (18)", title: "كاشف الروابط والتصيد", hint: "فحص فوري", keywords: "link url phishing رابط", onSelect: () => onOpenTool("url") },
      { id: "t-code", group: "الأدوات (18)", title: "محلل الكود والثغرات", hint: "XSS · SQLi", keywords: "audit code ثغرات", onSelect: () => onOpenTool("code") },
      { id: "t-secrets", group: "الأدوات (18)", title: "كاشف تسريب المفاتيح", hint: "API Keys", keywords: "secrets env github aws", onSelect: () => onOpenTool("secrets") },
      { id: "t-phishing", group: "الأدوات (18)", title: "فاحص رسائل التصيد", hint: "SMS · Email", keywords: "phishing scam رسالة", onSelect: () => onOpenTool("phishing") },
      { id: "t-prompt", group: "الأدوات (18)", title: "أمان أوامر الذكاء الاصطناعي", hint: "Prompt Guard", keywords: "injection ai", onSelect: () => onOpenTool("prompt") },
      { id: "t-gen", group: "الأدوات (18)", title: "مولد كلمات مرور ومفاتيح", hint: "CSPRNG", keywords: "generator random", onSelect: () => onOpenTool("generator") },
      { id: "t-jwt", group: "الأدوات (18)", title: "فاحص JWT والتشفير", hint: "SHA-256 · Base64", keywords: "jwt token hash", onSelect: () => onOpenTool("jwt-crypto") },
      { id: "t-configs", group: "الأدوات (18)", title: "مولد إعدادات الأمان", hint: "Nginx · Express", keywords: "csp gitignore env", onSelect: () => onOpenTool("configs") },
      { id: "t-subnet", group: "الأدوات (18)", title: "حاسبة الشبكات IPv4/CIDR", hint: "شبكات", keywords: "ip subnet mask", onSelect: () => onOpenTool("subnet") },
      { id: "t-regex", group: "الأدوات (18)", title: "مختبر التعبيرات النمطية Regex", hint: "مطورين", keywords: "regex redos", onSelect: () => onOpenTool("regex") },
      { id: "t-json", group: "الأدوات (18)", title: "منسق JSON ومقارنة Diff", hint: "TypeScript", keywords: "json format diff", onSelect: () => onOpenTool("json-diff") },
      { id: "t-cron", group: "الأدوات (18)", title: "صلاحيات chmod وجدول Cron", hint: "Linux", keywords: "chmod 777 cron", onSelect: () => onOpenTool("cron-chmod") },
      { id: "t-http", group: "الأدوات (18)", title: "مرجع HTTP والمنافذ الأمنية", hint: "TCP/UDP", keywords: "http status port 443", onSelect: () => onOpenTool("http-ports") },
      { id: "t-log", group: "الأدوات (18)", title: "محلل سجلات الأمان", hint: "Nginx/Apache", keywords: "log analyzer", onSelect: () => onOpenTool("log-analyzer") },
      { id: "t-img", group: "الأدوات (18)", title: "كاشف الصور المولّدة والفبركة", hint: "ELA · EXIF", keywords: "image fake ai صورة", onSelect: () => onOpenTool("image-forensics") },
      { id: "t-codes", group: "الأدوات (18)", title: "أكواد الهواتف الآمنة", hint: "USSD", keywords: "phone code *#06# ##002#", onSelect: () => onOpenTool("phone-codes") },
    ];

    for (const lang of PROGRAMMING_LANGUAGES) {
      base.push({
        id: `lang-${lang.id}`,
        group: "لغات البرمجة (17)",
        title: `${lang.name} — ${lang.arabicName}`,
        hint: "دليل وأمثلة",
        keywords: `${lang.name} ${lang.arabicName} ${lang.category}`,
        onSelect: () => onOpenLanguage(lang.id),
      });
    }
    return base;
  }, [onNavigate, onOpenTool, onOpenLanguage, onOpenAiMode, onOpenHemayaTab, onOpenAwarenessTab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems
      .filter((it) => `${it.group} ${it.title} ${it.hint} ${it.keywords}`.toLowerCase().includes(q))
      .slice(0, 20);
  }, [allItems, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="انتقل بسرعة إلى أداة، لغة برمجة، قسم حماية، أو مساعد ذكي..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث السريع"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">لا توجد نتائج مطابقة.</p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.onSelect();
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-right hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{item.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.group} · {item.hint}
                  </p>
                </div>
                <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>اختصار الفتح السريع</span>
          <span className="font-mono" dir="ltr">Ctrl + K / Esc</span>
        </div>
      </div>
    </div>
  );
}
