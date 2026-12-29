import { useMemo, useState } from "react";
import { Check, Copy, Search, Sparkles } from "lucide-react";
import { LEARNING_TRACKS, QUICK_REFERENCE_GROUPS, type LearningTrack, type Lesson } from "../data/content";

interface LearningHubProps {
  initialTrack?: LearningTrack["id"];
  onAskAi: (question: string) => void;
}

export function LearningHub({ initialTrack = "programming", onAskAi }: LearningHubProps) {
  const [selectedTrackId, setSelectedTrackId] = useState<LearningTrack["id"]>(initialTrack);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    LEARNING_TRACKS.find((t) => t.id === initialTrack)?.lessons[0].id || LEARNING_TRACKS[0].lessons[0].id,
  );
  const [query, setQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const activeTrack = useMemo(
    () => LEARNING_TRACKS.find((t) => t.id === selectedTrackId) || LEARNING_TRACKS[0],
    [selectedTrackId],
  );

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeTrack.lessons;
    return activeTrack.lessons.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.keyPoints.some((kp) => kp.toLowerCase().includes(q)),
    );
  }, [activeTrack, query]);

  const activeLesson: Lesson = useMemo(() => {
    const inFiltered = filteredLessons.find((l) => l.id === selectedLessonId);
    if (inFiltered) return inFiltered;
    return filteredLessons[0] || activeTrack.lessons[0];
  }, [filteredLessons, activeTrack, selectedLessonId]);

  const handleSelectTrack = (id: LearningTrack["id"]) => {
    setSelectedTrackId(id);
    const nextTrack = LEARNING_TRACKS.find((t) => t.id === id);
    if (nextTrack?.lessons[0]) {
      setSelectedLessonId(nextTrack.lessons[0].id);
    }
    setQuery("");
  };

  const handleCopyCode = async () => {
    if (!activeLesson.codeExample) return;
    try {
      await navigator.clipboard.writeText(activeLesson.codeExample);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Heading */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            مكتبة معرفية منظمة · البرمجة والذكاء الاصطناعي والأمن السيبراني
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            المسارات التعليمية الشاملة
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            دروس عملية مركزة باللغة العربية مع أمثلة كود قابلة للنسخ وتنبيهات لأكثر الأخطاء شيوعاً وتمارين تطبيقية.
          </p>
        </div>

        {/* Track selector segmented control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0 w-fit">
          {LEARNING_TRACKS.map((track) => (
            <button
              key={track.id}
              type="button"
              onClick={() => handleSelectTrack(track.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTrackId === track.id
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {track.shortTitle}
            </button>
          ))}
        </div>
      </div>

      {/* Track Overview Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-stretch bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 sm:p-8 flex flex-col justify-center space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            مسار تعليمي · {activeTrack.lessons.length} دروس عملية
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{activeTrack.title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            {activeTrack.description}
          </p>
        </div>
        <div className="relative bg-slate-200 dark:bg-slate-800 min-h-[200px]">
          <img
            src={activeTrack.image}
            alt={activeTrack.imageAlt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Lessons Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-8 items-start">
        <aside className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث داخل الدروس..."
              className="w-full pr-9 pl-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            {filteredLessons.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 p-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-center">
                لا توجد دروس مطابقة للبحث.
              </p>
            ) : (
              filteredLessons.map((lesson) => {
                const active = activeLesson.id === lesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className={`w-full text-right p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? "border-blue-700 bg-blue-50/70 dark:border-sky-500 dark:bg-sky-950/30"
                        : "border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                      {lesson.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {lesson.level} · {lesson.duration}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6 min-w-0">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4 space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeTrack.shortTitle} · {activeLesson.level} · {activeLesson.duration}
            </p>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {activeLesson.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeLesson.summary}
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">الأفكار الأساسية</h4>
            <ul className="space-y-2 pr-5 list-disc text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeLesson.keyPoints.map((kp, i) => (
                <li key={i}>{kp}</li>
              ))}
            </ul>
          </div>

          {activeLesson.codeExample && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-950 text-slate-100 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-300">
                <span className="truncate">{activeLesson.codeTitle || "مثال عملي"}</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? "تم النسخ" : "نسخ الكود"}</span>
                </button>
              </div>
              <pre dir="ltr" className="p-4 text-xs font-mono leading-relaxed overflow-x-auto">
                <code>{activeLesson.codeExample}</code>
              </pre>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20">
              <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-1">خطأ شائع يجب تجنبه</p>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{activeLesson.commonMistake}</p>
            </div>
            <div className="p-4 rounded-lg border border-blue-200 dark:border-sky-900/50 bg-blue-50/50 dark:bg-sky-950/20">
              <p className="text-xs font-bold text-blue-800 dark:text-sky-300 mb-1">تمرين عملي مقترح</p>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{activeLesson.practiceTask}</p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              تحتاج شرحاً أعمق أو أمثلة إضافية لهذا الدرس؟
            </span>
            <button
              type="button"
              onClick={() => onAskAi(`اشرح لي درس «${activeLesson.title}» بأمثلة إضافية مبسطة ومشروع تطبيقي صغير.`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>اسأل المساعد الذكي عن الدرس</span>
            </button>
          </div>
        </article>
      </div>

      {/* Quick Reference Cheatsheets */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-10 space-y-6">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">مرجع سريع للأوامر والرموز</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {QUICK_REFERENCE_GROUPS.map((group) => (
            <div
              key={group.title}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{group.title}</h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {group.items.map((row) => (
                  <div key={row.cmd} className="py-3 space-y-1">
                    <code dir="ltr" className="text-xs font-mono font-semibold text-blue-700 dark:text-sky-400 block text-left">
                      {row.cmd}
                    </code>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{row.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
