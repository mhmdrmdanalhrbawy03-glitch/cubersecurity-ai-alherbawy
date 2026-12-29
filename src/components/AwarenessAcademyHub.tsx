import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  MessageCircleWarning,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { BRAND_IMAGES } from "../data/content";
import { CYBER_COURSE_MODULES, SCAM_SIMULATOR_SCENARIOS } from "../data/cyberCourse36";
import { THREAT_RADAR_ITEMS, WHATSAPP_ISSUES } from "../data/protectionContent";

const COURSE_KEY = "madar_cyber36_completed_v1";

function loadCompletedCourse(): string[] {
  try {
    const raw = localStorage.getItem(COURSE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function Academy36Hub({ onAskAi }: { onAskAi: (question: string) => void }) {
  const [completed, setCompleted] = useState<string[]>(() => loadCompletedCourse());
  const [activeModId, setActiveModId] = useState(CYBER_COURSE_MODULES[0].id);
  const [bannerFailed, setBannerFailed] = useState(false);

  const toggleLesson = (id: string) => {
    setCompleted((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(COURSE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeMod = CYBER_COURSE_MODULES.find((m) => m.id === activeModId) || CYBER_COURSE_MODULES[0];
  const totalLessons = 36;
  const pct = Math.round((completed.length / totalLessons) * 100);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">أكاديمية مدار · الدورة الكاملة</p>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              دورة الأمن السيبراني الشاملة (36 درساً)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              6 وحدات منظمة من الصفر حتى حماية الحسابات والشبكات والبرمجة والاستجابة للحوادث، مع تتبع تقدمك محلياً.
            </p>
          </div>
          <div className="max-w-sm space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span>تقدمك في الدورة</span>
              <span className="tabular-nums text-blue-700 dark:text-sky-400">{completed.length} / {totalLessons} ({pct}%)</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-blue-700 dark:bg-sky-500 transition-all duration-300" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 bg-slate-900 min-h-[190px]">
          {!bannerFailed ? (
            <img
              src={BRAND_IMAGES.academyBanner}
              alt="مكتب دراسة وتطوير للأمن السيبراني والبرمجة"
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sky-400">
              <ShieldCheck className="w-12 h-12" />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-6 items-start">
        <aside className="flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0">
          {CYBER_COURSE_MODULES.map((mod) => {
            const doneCount = mod.lessons.filter((l) => completed.includes(l.id)).length;
            const active = mod.id === activeMod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModId(mod.id)}
                className={`text-right p-4 rounded-xl border transition-colors min-w-[230px] lg:min-w-0 cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white border-slate-900 dark:bg-sky-600 dark:border-sky-600"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] opacity-80 mb-1">
                  <span>{mod.lessons.length} دروس</span>
                  <span className="tabular-nums">{doneCount}/{mod.lessons.length}</span>
                </div>
                <p className="text-sm font-bold">{mod.title}</p>
              </button>
            );
          })}
        </aside>

        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{activeMod.title}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{activeMod.desc}</p>
          </div>

          {activeMod.lessons.map((lesson) => {
            const done = completed.includes(lesson.id);
            return (
              <div
                key={lesson.id}
                className={`p-5 rounded-2xl border transition-colors space-y-3 ${
                  done
                    ? "bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-900/50"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => toggleLesson(lesson.id)}
                    className="flex items-start gap-3 text-right flex-1 cursor-pointer"
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500 font-semibold">درس {lesson.number} من 36</p>
                      <h3 className={`text-base font-bold ${done ? "text-emerald-900 dark:text-emerald-300" : "text-slate-900 dark:text-white"}`}>
                        {lesson.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{lesson.summary}</p>
                    </div>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-800/70 text-xs">
                  <span className="text-slate-700 dark:text-slate-300">
                    <strong>تطبيق عملي:</strong> {lesson.action}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAskAi(`اشرح لي درس «${lesson.title}» بتفصيل وأمثلة عملية مبسطة.`)}
                    className="inline-flex items-center gap-1.5 text-blue-700 dark:text-sky-400 font-semibold hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>اشرحه بالمساعد الذكي</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

type AwarenessTab = "simulator" | "whatsapp" | "radar";

export function AwarenessHub({ initialTab = "simulator" }: { initialTab?: AwarenessTab }) {
  const [tab, setTab] = useState<AwarenessTab>(initialTab);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const score = useMemo(() => {
    let correct = 0;
    for (const sc of SCAM_SIMULATOR_SCENARIOS) {
      const picked = answers[sc.id];
      if (picked !== undefined && sc.options[picked]?.safe) correct += 1;
    }
    return correct;
  }, [answers]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">تعلّم وتوعية</p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            الهندسة الاجتماعية والمحاكاة ومشاكل واتساب ورادار التهديدات
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["simulator", "المحاكاة التفاعلية (8 مواقف)", Target],
              ["whatsapp", "مشاكل واتساب وحلولها", MessageCircleWarning],
              ["radar", "رادار التهديدات والتوعية", Radar],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                tab === id
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-sky-600 dark:border-sky-600"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === "simulator" && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>درجتك في مواقف كشف الخداع والهندسة الاجتماعية:</span>
            <span className="font-extrabold text-blue-700 dark:text-sky-400 tabular-nums">
              {score} / {SCAM_SIMULATOR_SCENARIOS.length} قرارات آمنة
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {SCAM_SIMULATOR_SCENARIOS.map((sc) => {
              const picked = answers[sc.id];
              return (
                <div key={sc.id} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-blue-700 dark:text-sky-400">{sc.channel}</p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{sc.title}</h3>
                  </div>
                  <p className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    «{sc.message}»
                  </p>
                  <div className="space-y-2">
                    {sc.options.map((opt, idx) => {
                      const isPicked = picked === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAnswers((p) => ({ ...p, [sc.id]: idx }))}
                          className={`w-full text-right p-3 rounded-xl border text-xs leading-relaxed transition-colors cursor-pointer ${
                            isPicked
                              ? opt.safe
                                ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
                                : "border-red-500 bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-200"
                              : "border-slate-200 dark:border-slate-700 hover:border-blue-600"
                          }`}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined && (
                    <p
                      className={`text-xs font-medium leading-relaxed ${
                        sc.options[picked].safe ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"
                      }`}
                    >
                      {sc.options[picked].feedback}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "whatsapp" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {WHATSAPP_ISSUES.map((item) => (
            <div key={item.id} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <strong>السبب الشائع:</strong> {item.cause}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong>الحل العملي:</strong> {item.solution}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "radar" && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            مرجع توعوي لأبرز أساليب الاحتيال والتهديدات الرقمية المنتشرة وطرق الوقاية منها عملياً.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {THREAT_RADAR_ITEMS.map((item) => (
              <div key={item.title} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <span className="text-[11px] font-semibold text-blue-700 dark:text-sky-400">{item.category}</span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.pattern}</p>
                <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-900 dark:text-emerald-200">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{item.defense}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
