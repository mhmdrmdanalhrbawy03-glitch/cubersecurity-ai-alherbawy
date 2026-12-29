import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { BRAND_IMAGES } from "../data/content";
import type { AssistantMode, SectionId, ToolId } from "../types/app";

interface SiteMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (section: SectionId) => void;
  onOpenTool: (tool: ToolId) => void;
  onOpenAiMode: (mode: AssistantMode) => void;
  onOpenHemayaTab: (tab: "overview" | "emergency" | "removal" | "threats" | "faq" | "report") => void;
  onOpenAwarenessTab: (tab: "simulator" | "whatsapp" | "radar") => void;
  onOpenAboutTab: (tab: "about" | "privacy" | "terms") => void;
  onOpenAuth: () => void;
}

interface MenuGroup {
  title: string;
  items: Array<{
    label: string;
    keywords?: string;
    accent?: "danger" | "bold";
    action: () => void;
  }>;
}

export function SiteMenuDrawer({
  open,
  onClose,
  onNavigate,
  onOpenTool,
  onOpenAiMode,
  onOpenHemayaTab,
  onOpenAwarenessTab,
  onOpenAboutTab,
  onOpenAuth,
}: SiteMenuDrawerProps) {
  const [query, setQuery] = useState("");

  const groups: MenuGroup[] = useMemo(
    () => [
      {
        title: "الرئيسية",
        items: [{ label: "الصفحة الرئيسية", keywords: "home بداية", accent: "bold", action: () => onNavigate("home") }],
      },
      {
        title: "قسم «حماية» (الابتزاز والتهديدات)",
        items: [
          { label: "مساعد حماية (شات)", keywords: "ابتزاز تهديد ذكاء ai", accent: "bold", action: () => onOpenAiMode("hemaya") },
          { label: "نظرة عامة", keywords: "حماية", action: () => onOpenHemayaTab("overview") },
          { label: "محتاج مساعدة الآن (طوارئ)", keywords: "فوري خطر خطة", accent: "danger", action: () => onOpenHemayaTab("emergency") },
          { label: "أدوات إزالة الصور (StopNCII · Take It Down · المنصات)", keywords: "صور جوجل ميتا تيك توك واتساب تيليجرام سبيك اب", action: () => onOpenHemayaTab("removal") },
          { label: "أنواع التهديدات (8 حالات)", keywords: "مفبركة انتحال اختراق عاطفي فلوس محادثات", action: () => onOpenHemayaTab("threats") },
          { label: "أسئلة وأجوبة", keywords: "faq", action: () => onOpenHemayaTab("faq") },
          { label: "الإبلاغ الرسمي", keywords: "108 16000 مباحث", action: () => onOpenHemayaTab("report") },
        ],
      },
      {
        title: "مركز العثور على الهاتف",
        items: [
          { label: "أندرويد · سامسونج · آيفون · فحص IMEI", keywords: "سرقة ضياع تتبع جهاز", action: () => onNavigate("find-phone") },
          { label: "أكواد الهواتف الآمنة", keywords: "ussd 06 تحويل مكالمات", action: () => onOpenTool("phone-codes") },
        ],
      },
      {
        title: "قسم «الفرمطة» وحماية البيانات",
        items: [
          { label: "مساعد الفرمطة (شات)", keywords: "مسح ضبط مصنع", accent: "bold", action: () => onOpenAiMode("formata") },
          { label: "نظرة عامة · اللينك اللي بيفرمت · الفرمطة عن بُعد · الاسترداد", keywords: "نسخ احتياطي بيانات", action: () => onNavigate("formata") },
        ],
      },
      {
        title: "الأمن السيبراني والأدوات",
        items: [
          { label: "الدورة الكاملة (36 درساً)", keywords: "اكاديمية كورس تعليم", action: () => onNavigate("academy") },
          { label: "كاشف الصور المولّدة والتعديل والفبركة (ELA)", keywords: "exif ذكاء صور", action: () => onOpenTool("image-forensics") },
          { label: "جميع الأدوات البرمجية والأمنية (18 أداة)", keywords: "روابط باسورد تسريب jwt regex json", action: () => onNavigate("tools") },
          { label: "حماية واتساب والتطبيقات (25 خطوة)", keywords: "تأمين تيليجرام فيسبوك انستجرام بنوك", action: () => onNavigate("accounts") },
        ],
      },
      {
        title: "البرمجة ومحرر الأكواد",
        items: [
          { label: "محرر الأكواد (مدار Studio)", keywords: "vscode ide كود معاينة", accent: "bold", action: () => onNavigate("ide") },
          { label: "موسوعة لغات البرمجة (17 لغة)", keywords: "python javascript html css sql java cpp", action: () => onNavigate("languages") },
          { label: "إنشاء مواقع الويب (7 مراحل)", keywords: "تصميم موقع ويب", action: () => onNavigate("web") },
          { label: "المساعد الذكي الشامل (9 خبراء)", keywords: "ai شات", action: () => onNavigate("assistant") },
        ],
      },
      {
        title: "تعلّم وتوعية",
        items: [
          { label: "الهندسة الاجتماعية والمحاكاة التفاعلية", keywords: "اختبار مواقف خداع", action: () => onOpenAwarenessTab("simulator") },
          { label: "مشاكل واتساب وحلولها", keywords: "واتس حظر استرجاع", action: () => onOpenAwarenessTab("whatsapp") },
          { label: "رادار التهديدات والتوعية", keywords: "نصب تحذير", action: () => onOpenAwarenessTab("radar") },
        ],
      },
      {
        title: "حسابي وعن الموقع",
        items: [
          { label: "تسجيل الدخول / حسابي", keywords: "اشتراك دخول", action: onOpenAuth },
          { label: "من نحن", keywords: "محمد رمضان الحرباوي مدار", action: () => onOpenAboutTab("about") },
          { label: "سياسة الخصوصية", keywords: "بيانات أمان", action: () => onOpenAboutTab("privacy") },
          { label: "شروط الاستخدام", keywords: "قوانين", action: () => onOpenAboutTab("terms") },
        ],
      },
    ],
    [onNavigate, onOpenTool, onOpenAiMode, onOpenHemayaTab, onOpenAwarenessTab, onOpenAboutTab, onOpenAuth],
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((it) => `${g.title} ${it.label} ${it.keywords || ""}`.toLowerCase().includes(q)),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, query]);

  if (!open) return null;

  const go = (fn: () => void) => {
    fn();
    setQuery("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-start" onClick={onClose}>
      <aside
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl"
      >
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <img
              src={BRAND_IMAGES.icon}
              alt="شعار مدار"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-800 shrink-0"
            />
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">أقسام الموقع</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Instant Menu Search */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن قسم أو أداة أو مساعد..."
              className="w-full pr-9 pl-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 dark:focus:border-sky-500 outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {filteredGroups.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">لا توجد أقسام مطابقة لبحثك.</p>
          ) : (
            filteredGroups.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-extrabold text-blue-700 dark:text-sky-400 px-3 mb-1.5">{group.title}</p>
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => go(item.action)}
                      className={`w-full text-right px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer ${
                        item.accent === "danger"
                          ? "text-red-600 dark:text-red-400 font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                          : item.accent === "bold"
                            ? "text-slate-900 dark:text-white font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-center text-[11px] font-semibold text-slate-600 dark:text-slate-400 shrink-0">
          برعاية وتطوير محمد رمضان الحرباوي
        </div>
      </aside>
    </div>
  );
}
