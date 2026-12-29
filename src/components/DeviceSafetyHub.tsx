import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ExternalLink,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { BRAND_IMAGES } from "../data/content";
import {
  FIND_PHONE_PLATFORMS,
  FORMATA_GUIDE_SECTIONS,
  SAFE_PHONE_CODES,
  validateImeiNumber,
} from "../data/protectionContent";

export function PhoneCodesTool() {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const rows = SAFE_PHONE_CODES.filter(
    (r) => !q || `${r.code} ${r.platform} ${r.purpose}`.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-4">
      <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3 rounded-xl">
        تنبيه أمان: يعرض هذا الدليل أكواد الفحص وإلغاء التحويل الآمنة فقط. لا تكتب أبداً أي كود فورمات أو تحويل مكالمات (مثل *21*) يرسله لك شخص مجهول.
      </p>
      <input
        type="text"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="ابحث عن كود مثل *#06# أو تحويل المكالمات أو Samsung..."
        className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
      />
      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="w-full text-xs sm:text-sm">
          <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 text-xs">
            <tr>
              <th className="p-3 text-right">الكود</th>
              <th className="p-3 text-right">الأجهزة</th>
              <th className="p-3 text-right">الوظيفة</th>
              <th className="p-3 text-right">الأمان</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map((row) => (
              <tr key={row.code}>
                <td className="p-3 font-mono font-bold text-blue-700 dark:text-sky-400 whitespace-nowrap" dir="ltr">
                  {row.code}
                </td>
                <td className="p-3 whitespace-nowrap">{row.platform}</td>
                <td className="p-3">{row.purpose}</td>
                <td className="p-3 text-emerald-700 dark:text-emerald-400 text-xs whitespace-nowrap">{row.safety}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FindPhoneHub() {
  const [selectedPlatform, setSelectedPlatform] = useState<"android" | "samsung" | "iphone">("android");
  const [imeiInput, setImeiInput] = useState("");
  const [imgFailed, setImgFailed] = useState(false);
  const imeiResult = useMemo(() => (imeiInput.trim() ? validateImeiNumber(imeiInput) : null), [imeiInput]);

  const currentPlatform = FIND_PHONE_PLATFORMS.find((p) => p.id === selectedPlatform) || FIND_PHONE_PLATFORMS[0];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-slate-200 dark:border-slate-800 pb-8">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-3">
          <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">مركز العثور على الهاتف</p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            تتبّع وتأمين الهاتف المفقود أو المسروق
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            روابط وخطوات رسمية لكل الأجهزة (Android وSamsung وiPhone)، فحص صيغة رقم IMEI، وأكواد الهواتف الآمنة.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[180px]">
          {!imgFailed ? (
            <img
              src={BRAND_IMAGES.deviceBanner}
              alt="هاتف ذكي وبوصلة دقيقة ومفتاح أمان"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">
              <Smartphone className="w-10 h-10" />
            </div>
          )}
        </div>
      </div>

      {/* Platform Switcher */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {FIND_PHONE_PLATFORMS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPlatform(p.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                p.id === selectedPlatform
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-sky-600 dark:border-sky-600"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>{p.name}</span>
            </button>
          ))}
        </div>

        <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-400">
              <MapPin className="w-4 h-4" />
              <span dir="ltr">{currentPlatform.service}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">متطلبات التتبع</h2>
            <ul className="list-disc pr-5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {currentPlatform.prerequisites.map((pr, i) => (
                <li key={i}>{pr}</li>
              ))}
            </ul>
            <a
              href={currentPlatform.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-fit inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
            >
              <span>افتح الخدمة الرسمية</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">خطوات الطوارئ بالترتيب</h3>
            <ol className="list-decimal pr-5 space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {currentPlatform.steps.map((st, i) => (
                <li key={i}>{st}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* IMEI Checker */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-700 dark:text-sky-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">فاحص صيغة رقم IMEI (خوارزمية Luhn)</h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          استخرج الرقم من هاتفك بطلب <code dir="ltr" className="font-mono font-bold">*#06#</code> أو من علبة الهاتف. هذا الفحص يتحقق من صحة الرقم رياضياً داخل متصفحك فقط ولا يرسل الرقم لأي خادم.
        </p>
        <input
          dir="ltr"
          type="text"
          maxLength={20}
          value={imeiInput}
          onChange={(e) => setImeiInput(e.target.value)}
          placeholder="356938035643809"
          className="w-full max-w-md px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm"
        />
        {imeiResult && (
          <div
            className={`p-4 rounded-xl border text-sm space-y-1 ${
              imeiResult.valid
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"
                : "border-red-200 bg-red-50/70 text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"
            }`}
          >
            <p className="font-semibold">{imeiResult.message}</p>
            {imeiResult.lengthOk && (
              <p className="font-mono text-xs" dir="ltr">
                IMEI: {imeiResult.cleaned} · TAC: {imeiResult.tac}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Safe USSD Codes */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Phone className="w-5 h-5 text-blue-700 dark:text-sky-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">أكواد الهواتف الآمنة وفحص تحويل المكالمات</h2>
        </div>
        <PhoneCodesTool />
      </div>
    </section>
  );
}

export function FormataHub({ onOpenAiFormata }: { onOpenAiFormata: (prompt?: string) => void }) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">قسم «الفرمطة» · الوعي وحماية البيانات</p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            كل ما تحتاج معرفته عن الفرمطة وحقيقة «اللينك اللي بيفرمت»
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            شرح عملي ومبسط لإعادة ضبط المصنع، الفرمطة القانونية عن بُعد لجهازك المسروق، تأمين بياناتك قبل أي طارئ، واستردادها لو تم المسح فعلاً.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAiFormata("وصلني رابط يُقال إنه يفرمت الهاتف — اشرح لي الحقيقة وكيف أتأكد أن جهازي آمن؟")}
          className="w-fit inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>مساعد الفرمطة (شات)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {FORMATA_GUIDE_SECTIONS.map((sec) => (
          <div key={sec.id} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{sec.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{sec.summary}</p>
            <ul className="list-disc pr-5 space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {sec.points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
            {sec.highlight && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>{sec.highlight}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
