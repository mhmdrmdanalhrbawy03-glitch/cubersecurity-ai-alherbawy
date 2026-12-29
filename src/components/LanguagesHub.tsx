import { useMemo, useState } from "react";
import { Check, CheckCircle2, Copy, FileCode2, Search, ShieldCheck, Sparkles } from "lucide-react";
import {
  LANGUAGE_CATEGORIES,
  PROGRAMMING_LANGUAGES,
  type LanguageCategory,
  type ProgrammingLanguage,
} from "../data/languages";

interface LanguagesHubProps {
  initialLanguageId?: string;
  completedLanguageIds: string[];
  onToggleLanguageCompleted: (langId: string) => void;
  onAskAi: (prompt: string) => void;
  onAuditCode: () => void;
}

function MiniCopy({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? "تم النسخ" : "نسخ"}</span>
    </button>
  );
}

export function LanguagesHub({
  initialLanguageId,
  completedLanguageIds,
  onToggleLanguageCompleted,
  onAskAi,
  onAuditCode,
}: LanguagesHubProps) {
  const [category, setCategory] = useState<"all" | LanguageCategory>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>(initialLanguageId || PROGRAMMING_LANGUAGES[0].id);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PROGRAMMING_LANGUAGES.filter((lang) => {
      const catOk = category === "all" || lang.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.arabicName.includes(q) ||
        lang.bestFor.toLowerCase().includes(q) ||
        lang.overview.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  const active: ProgrammingLanguage = useMemo(() => {
    return (
      filtered.find((l) => l.id === selectedId) ||
      filtered[0] ||
      PROGRAMMING_LANGUAGES[0]
    );
  }, [filtered, selectedId]);

  const isCompleted = completedLanguageIds.includes(active.id);
  const progressPct = Math.round((completedLanguageIds.length / PROGRAMMING_LANGUAGES.length) * 100);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            موسوعة البرمجة · {PROGRAMMING_LANGUAGES.length} لغة وتقنية أساسية
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            تعلّم جميع لغات البرمجة
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            خرائط تعلم عملية، أمثلة كود حقيقية، نصائح أمان خاصة بكل لغة، ومشروع تطبيقي لكل لغة من الصفر حتى الاحتراف.
          </p>
        </div>

        <div className="min-w-[220px] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">تقدمك في اللغات</span>
            <span className="font-bold tabular-nums text-slate-900 dark:text-white">
              {completedLanguageIds.length} / {PROGRAMMING_LANGUAGES.length}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-blue-700 dark:bg-sky-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {LANGUAGE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat.id
                  ? "bg-slate-900 text-white dark:bg-sky-600"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن لغة (Python, Rust, SQL...)"
            className="w-full pr-9 pl-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Master-Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-8 items-start">
        {/* Language List */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2 max-h-[680px] overflow-y-auto pl-1">
          {filtered.length === 0 ? (
            <div className="col-span-full p-6 text-center text-sm text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              لا توجد لغات مطابقة لبحثك.
            </div>
          ) : (
            filtered.map((lang) => {
              const isSelected = active.id === lang.id;
              const done = completedLanguageIds.includes(lang.id);
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setSelectedId(lang.id)}
                  className={`text-right p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? "border-blue-700 bg-blue-50/80 dark:border-sky-500 dark:bg-sky-950/30"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: lang.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate font-mono" dir="ltr">
                        {lang.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {lang.arabicName} · {lang.level}
                    </p>
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {/* Active Language Guide */}
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-8 min-w-0">
          {/* Header */}
          <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {active.categoryLabel} · {active.level} · ظهورها {active.year}
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono" dir="ltr">
                  {active.name}
                </h2>
                <span className="text-lg font-bold text-slate-600 dark:text-slate-300">
                  {active.arabicName}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {active.overview}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                الأكثر استخداماً في: <span className="text-slate-800 dark:text-slate-200 font-medium">{active.bestFor}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => onToggleLanguageCompleted(active.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCompleted
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isCompleted ? "تم إتقان الأساسيات" : "علّمها كمكتملة"}</span>
            </button>
          </div>

          {/* Learning Roadmap */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">خطة تعلم {active.name} خطوة بخطوة</h3>
            <ol className="space-y-2.5">
              {active.roadmapSteps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-sm"
                >
                  <span className="font-mono text-xs font-bold text-blue-700 dark:text-sky-400 tabular-nums mt-0.5 shrink-0">
                    0{i + 1}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Code Examples */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950 text-slate-100">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-300">
                <span>أول برنامج (Hello World)</span>
                <MiniCopy text={active.helloCode} />
              </div>
              <pre dir="ltr" className="p-4 text-xs font-mono leading-relaxed overflow-x-auto">
                <code>{active.helloCode}</code>
              </pre>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950 text-slate-100">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-300">
                <span className="truncate">{active.coreConceptTitle}</span>
                <MiniCopy text={active.coreConceptCode} />
              </div>
              <pre dir="ltr" className="p-4 text-xs font-mono leading-relaxed overflow-x-auto">
                <code>{active.coreConceptCode}</code>
              </pre>
            </div>
          </div>

          {/* Security Tip + Mini Project */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>نصيحة أمان خاصة بـ {active.name}</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{active.securityTip}</p>
            </div>

            <div className="p-5 rounded-xl border border-blue-200 dark:border-sky-900/50 bg-blue-50/50 dark:bg-sky-950/20 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-800 dark:text-sky-300">
                <FileCode2 className="w-4 h-4 shrink-0" />
                <span>مشروع تطبيقي مقترح</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{active.miniProject}</p>
            </div>
          </div>

          {/* Action Handoffs */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  `اشرح لي لغة ${active.name} (${active.arabicName}) من الصفر بشكل مبسط جداً مع 3 تمارين عملية وحلولها.`,
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>ابدأ درساً تفاعلياً مع المساعد الذكي</span>
            </button>
            <button
              type="button"
              onClick={onAuditCode}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              افحص كود {active.name} أمنياً
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
