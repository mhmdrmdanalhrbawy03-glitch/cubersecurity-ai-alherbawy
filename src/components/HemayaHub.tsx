import { useState } from "react";
import {
  AlertTriangle,
  ExternalLink,
  HelpCircle,
  MessageCircleHeart,
  PhoneCall,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { BRAND_IMAGES } from "../data/content";
import {
  HEMAYA_FAQS,
  HEMAYA_REMOVAL_TOOLS,
  HEMAYA_THREAT_TYPES,
  OFFICIAL_REPORTING_CHANNELS,
} from "../data/protectionContent";

type HemayaTab = "overview" | "emergency" | "removal" | "threats" | "faq" | "report";

interface HemayaHubProps {
  initialTab?: HemayaTab;
  onOpenAiHemaya: (starterPrompt?: string) => void;
  onOpenImageLab: () => void;
  onOpenAccountProtection: () => void;
}

export function HemayaHub({
  initialTab = "overview",
  onOpenAiHemaya,
  onOpenImageLab,
  onOpenAccountProtection,
}: HemayaHubProps) {
  const [tab, setTab] = useState<HemayaTab>(initialTab);
  const [activeThreatId, setActiveThreatId] = useState(HEMAYA_THREAT_TYPES[0].id);
  const [bannerFailed, setBannerFailed] = useState(false);

  const activeThreat = HEMAYA_THREAT_TYPES.find((t) => t.id === activeThreatId) || HEMAYA_THREAT_TYPES[0];

  const TABS: Array<{ id: HemayaTab; label: string }> = [
    { id: "overview", label: "نظرة عامة" },
    { id: "emergency", label: "محتاج مساعدة الآن" },
    { id: "removal", label: "أدوات إزالة الصور" },
    { id: "threats", label: "أنواع التهديدات (8)" },
    { id: "faq", label: "أسئلة وأجوبة" },
    { id: "report", label: "الإبلاغ الرسمي" },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">
            قسم «حماية» · دعم سري · بدون إرسال صورك أو بياناتك
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            الحماية من الابتزاز الإلكتروني والتهديدات الرقمية
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            خطوات عملية هادئة، أدوات إزالة الصور الرسمية (StopNCII وTake It Down والمنصات الكبرى)، دليل التصرف مع 8 أنواع تهديدات، وقنوات الإبلاغ الرسمية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAiHemaya("أواجه تهديداً إلكترونياً وأريد خطوات هادئة وعملية لحماية نفسي الآن.")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            <MessageCircleHeart className="w-4 h-4" />
            <span>مساعد حماية (شات)</span>
          </button>
          <button
            type="button"
            onClick={onOpenImageLab}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ScanSearch className="w-4 h-4" />
            <span>فحص صورة مفبركة</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? item.id === "emergency"
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-slate-900 text-white border-slate-900 dark:bg-sky-600 dark:border-sky-600"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 aspect-[21/8] min-h-[190px]">
            {!bannerFailed ? (
              <img
                src={BRAND_IMAGES.hemayaBanner}
                alt="درع الحماية والخصوصية الرقمية"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-300">
                <ShieldCheck className="w-12 h-12 text-sky-400" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent flex items-end p-6 sm:p-8">
              <div className="space-y-1 max-w-xl text-white">
                <p className="text-xs font-medium text-sky-300">خصوصية كاملة · دعم عملي غير لائم</p>
                <p className="text-base sm:text-lg font-bold">
                  كل ما تحتاجه للتصرف بهدوء ومنع انتشار أي محتوى وحماية حساباتك قانونياً.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-red-50/80 dark:bg-red-950/25 border border-red-200 dark:border-red-900/60 space-y-3">
              <AlertTriangle className="w-6 h-6 text-red-600" />
              <h2 className="text-lg font-bold text-red-950 dark:text-red-200">تتعرض لتهديد الآن؟</h2>
              <p className="text-sm text-red-900/80 dark:text-red-200/80 leading-relaxed">
                لا تدفع ولا تتفاوض ولا تحذف الدليل. افتح خطة الطوارئ الفورية للتصرف الصحيح خطوة بخطوة.
              </p>
              <button
                type="button"
                onClick={() => setTab("emergency")}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                افتح خطة الطوارئ ←
              </button>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <ShieldCheck className="w-6 h-6 text-blue-700 dark:text-sky-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">أدوات إزالة الصور (8 منصات)</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                وصول مباشر لـ StopNCII وTake It Down وإبلاغات Google وMeta وTikTok وWhatsApp وTelegram وSpeak Up.
              </p>
              <button
                type="button"
                onClick={() => setTab("removal")}
                className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                استعراض أدوات الإزالة ←
              </button>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <PhoneCall className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">الإبلاغ الرسمي والدعم</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                الأرقام الرسمية (مثل مباحث الإنترنت 108 ونجدة الطفل 16000) وقنوات البلاغات في الدول العربية.
              </p>
              <button
                type="button"
                onClick={() => setTab("report")}
                className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                عرض قنوات الإبلاغ ←
              </button>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                لا تنتظر حدوث المشكلة — أمّن حساباتك اليوم
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                دليل عملي لتأمين واتساب وتيليجرام وإنستجرام وفيسبوك وجوجل والمحافظ البنكية (25 خطوة عملية).
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAccountProtection}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-sky-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              افتح دليل تأمين الحسابات
            </button>
          </div>
        </div>
      )}

      {tab === "emergency" && (
        <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-red-700 dark:text-red-400">
              خطة التصرف الفورية — تنفّس بهدوء وطبّق بالترتيب
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              أنت لست السبب في الجريمة، والتصرف الهادئ والمنظّم يحميك ويضعف موقف المبتز تماماً.
            </p>
          </div>
          <ol className="space-y-4">
            {[
              { t: "1. لا تدفع ولا ترسل أي صور أو ردود إضافية", d: "الدفع يفتح الباب لمطالب أكبر ولا يضمن الحذف أبداً. أوقف المحادثة فوراً." },
              { t: "2. وثّق الأدلة قبل الحظر", d: "التقط لقطات شاشة للتهديدات، واحفظ رابط الحساب (URL)، ورقم الهاتف أو المحفظة إن وُجد، والتاريخ والوقت." },
              { t: "3. امنع انتشار الصور الخاصة عبر البصمة الرقمية", d: "إذا كانت الصورة لديك، استخدم StopNCII.org (18+) أو Take It Down (دون 18) دون رفع الصورة نفسها." },
              { t: "4. أمّن حساباتك وأغلق الجلسات", d: "غيّر كلمة مرور البريد والحسابات المتأثرة، فعّل 2FA/Passkey، واحذف أي جهاز مرتبط غير معروف." },
              { t: "5. احظر المبتز وأبلغ رسمياً", d: "قدّم بلاغاً داخل المنصة واستعن بجهة رسمية (مثل 108 لمباحث الإنترنت أو 16000 لنجدة الطفل في مصر) أو شخص موثوق." },
            ].map((step) => (
              <li key={step.t} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{step.t}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{step.d}</p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {tab === "removal" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {HEMAYA_REMOVAL_TOOLS.map((tool) => (
            <div key={tool.id} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{tool.name}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{tool.shortDesc}</p>
                <ul className="list-disc pr-5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {tool.howItHelps.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-2.5 rounded-lg">
                  {tool.note}
                </p>
              </div>
              <a
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-fit inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
              >
                <span>فتح الخدمة الرسمية</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      )}

      {tab === "threats" && (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {HEMAYA_THREAT_TYPES.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => setActiveThreatId(th.id)}
                className={`text-right px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  th.id === activeThreat.id
                    ? "bg-blue-700 text-white border-blue-700 dark:bg-sky-600 dark:border-sky-600"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                }`}
              >
                {th.title}
              </button>
            ))}
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
            <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
                <ShieldAlert className="w-4 h-4" />
                <span>دليل التعامل مع الموقف</span>
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{activeThreat.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">{activeThreat.summary}</p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">ماذا تفعل فوراً؟</h3>
              <ol className="list-decimal pr-5 space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeThreat.immediateSteps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-red-700 dark:text-red-400">ما يجب تجنّبه تماماً</h3>
              <ul className="list-disc pr-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {activeThreat.avoid.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-900/60 text-xs text-blue-950 dark:text-sky-200">
              <strong>توثيق الأدلة:</strong> {activeThreat.evidenceTip}
            </div>
          </div>
        </div>
      )}

      {tab === "faq" && (
        <div className="space-y-3">
          {HEMAYA_FAQS.map((faq, i) => (
            <div key={i} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-start gap-2.5">
                <HelpCircle className="w-5 h-5 text-blue-700 dark:text-sky-400 shrink-0 mt-0.5" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">{faq.q}</h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed pr-7">{faq.a}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "report" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {OFFICIAL_REPORTING_CHANNELS.map((ch) => (
            <div key={ch.title} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">{ch.scope}</p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{ch.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{ch.details}</p>
              </div>
              {ch.url && (
                <a
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-fit inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span>{ch.actionLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
