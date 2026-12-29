import { X } from "lucide-react";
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
  if (!open) return null;

  const go = (fn: () => void) => {
    fn();
    onClose();
  };

  const linkCls =
    "w-full text-right px-3 py-2 text-sm rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer";
  const groupTitleCls = "text-xs font-extrabold text-blue-700 dark:text-sky-400 px-3 mb-1.5";

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-start" onClick={onClose}>
      <aside
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl"
      >
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">أقسام الموقع</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div>
            <button type="button" onClick={() => go(() => onNavigate("home"))} className={`${linkCls} font-bold`}>
              الرئيسية
            </button>
          </div>

          {/* قسم حماية */}
          <div>
            <p className={groupTitleCls}>قسم «حماية» (الابتزاز والتهديدات)</p>
            <button type="button" onClick={() => go(() => onOpenAiMode("hemaya"))} className={`${linkCls} font-semibold`}>
              مساعد حماية (شات)
            </button>
            <button type="button" onClick={() => go(() => onOpenHemayaTab("overview"))} className={linkCls}>نظرة عامة</button>
            <button type="button" onClick={() => go(() => onOpenHemayaTab("emergency"))} className={`${linkCls} text-red-600 dark:text-red-400 font-semibold`}>
              محتاج مساعدة الآن (طوارئ)
            </button>
            <button type="button" onClick={() => go(() => onOpenHemayaTab("removal"))} className={linkCls}>أدوات إزالة الصور (StopNCII · Take It Down · المنصات)</button>
            <button type="button" onClick={() => go(() => onOpenHemayaTab("threats"))} className={linkCls}>أنواع التهديدات (8 حالات)</button>
            <button type="button" onClick={() => go(() => onOpenHemayaTab("faq"))} className={linkCls}>أسئلة وأجوبة</button>
            <button type="button" onClick={() => go(() => onOpenHemayaTab("report"))} className={linkCls}>الإبلاغ الرسمي</button>
          </div>

          {/* العثور على الهاتف */}
          <div>
            <p className={groupTitleCls}>مركز العثور على الهاتف</p>
            <button type="button" onClick={() => go(() => onNavigate("find-phone"))} className={linkCls}>
              أندرويد · سامسونج · آيفون · فحص IMEI
            </button>
            <button type="button" onClick={() => go(() => onOpenTool("phone-codes"))} className={linkCls}>
              أكواد الهواتف الآمنة
            </button>
          </div>

          {/* قسم الفرمطة */}
          <div>
            <p className={groupTitleCls}>قسم «الفرمطة» وحماية البيانات</p>
            <button type="button" onClick={() => go(() => onOpenAiMode("formata"))} className={`${linkCls} font-semibold`}>
              مساعد الفرمطة (شات)
            </button>
            <button type="button" onClick={() => go(() => onNavigate("formata"))} className={linkCls}>
              نظرة عامة · اللينك اللي بيفرمت · الفرمطة عن بُعد · الاسترداد
            </button>
          </div>

          {/* الأمن السيبراني وأدوات الكشف */}
          <div>
            <p className={groupTitleCls}>الأمن السيبراني والأدوات</p>
            <button type="button" onClick={() => go(() => onNavigate("academy"))} className={linkCls}>
              الدورة الكاملة (36 درساً)
            </button>
            <button type="button" onClick={() => go(() => onOpenTool("image-forensics"))} className={linkCls}>
              كاشف الصور المولّدة والتعديل والفبركة (ELA)
            </button>
            <button type="button" onClick={() => go(() => onNavigate("tools"))} className={linkCls}>
              جميع الأدوات البرمجية والأمنية (18 أداة)
            </button>
            <button type="button" onClick={() => go(() => onNavigate("accounts"))} className={linkCls}>
              حماية واتساب والتطبيقات (25 خطوة)
            </button>
          </div>

          {/* البرمجة والذكاء الاصطناعي */}
          <div>
            <p className={groupTitleCls}>البرمجة ومحرر الأكواد</p>
            <button type="button" onClick={() => go(() => onNavigate("ide"))} className={`${linkCls} font-semibold`}>
              محرر الأكواد (مدار Studio)
            </button>
            <button type="button" onClick={() => go(() => onNavigate("languages"))} className={linkCls}>
              موسوعة لغات البرمجة (17 لغة)
            </button>
            <button type="button" onClick={() => go(() => onNavigate("web"))} className={linkCls}>
              إنشاء مواقع الويب (7 مراحل)
            </button>
            <button type="button" onClick={() => go(() => onNavigate("assistant"))} className={linkCls}>
              المساعد الذكي الشامل (9 خبراء)
            </button>
          </div>

          {/* تعلّم وتوعية */}
          <div>
            <p className={groupTitleCls}>تعلّم وتوعية</p>
            <button type="button" onClick={() => go(() => onOpenAwarenessTab("simulator"))} className={linkCls}>
              الهندسة الاجتماعية والمحاكاة التفاعلية
            </button>
            <button type="button" onClick={() => go(() => onOpenAwarenessTab("whatsapp"))} className={linkCls}>
              مشاكل واتساب وحلولها
            </button>
            <button type="button" onClick={() => go(() => onOpenAwarenessTab("radar"))} className={linkCls}>
              رادار التهديدات والتوعية
            </button>
          </div>

          {/* حسابي + عن الموقع */}
          <div>
            <p className={groupTitleCls}>حسابي وعن الموقع</p>
            <button type="button" onClick={() => go(onOpenAuth)} className={linkCls}>تسجيل الدخول / حسابي</button>
            <button type="button" onClick={() => go(() => onOpenAboutTab("about"))} className={linkCls}>من نحن</button>
            <button type="button" onClick={() => go(() => onOpenAboutTab("privacy"))} className={linkCls}>سياسة الخصوصية</button>
            <button type="button" onClick={() => go(() => onOpenAboutTab("terms"))} className={linkCls}>شروط الاستخدام</button>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-center text-[11px] font-semibold text-slate-600 dark:text-slate-400 shrink-0">
          برعاية وتطوير محمد رمضان الحرباوي
        </div>
      </aside>
    </div>
  );
}
