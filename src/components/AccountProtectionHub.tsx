import { useMemo, useState } from "react";
import { Check, RotateCcw, ShieldAlert, Smartphone } from "lucide-react";
import {
  ACCOUNT_CHECKLIST_ITEMS,
  APP_SECURITY_GUIDES,
  EMERGENCY_STEPS,
} from "../data/content";
import { loadChecklistState, saveChecklistState } from "../utils/storage";
import type { ToolId } from "../types/app";

interface AccountProtectionHubProps {
  onOpenTool: (tool: ToolId) => void;
  externalCompletedIds?: string[];
  onToggleExternal?: (id: string) => void;
}

const CATEGORIES = [
  { id: "all", label: "الكل" },
  { id: "mfa", label: "المصادقة وواتساب" },
  { id: "passwords", label: "كلمات المرور" },
  { id: "social", label: "التطبيقات والمجموعات" },
  { id: "email", label: "البريد والتصيد" },
  { id: "network", label: "الشبكات وIP" },
  { id: "devices", label: "الأجهزة والنسخ" },
] as const;

const PRIORITY_TEXT: Record<"essential" | "recommended" | "advanced", string> = {
  essential: "أساسي",
  recommended: "موصى به",
  advanced: "متقدم",
};

export function AccountProtectionHub({
  onOpenTool,
  externalCompletedIds,
  onToggleExternal,
}: AccountProtectionHubProps) {
  const [localCheckedMap, setLocalCheckedMap] = useState<Record<string, boolean>>(() =>
    loadChecklistState(),
  );
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [activeAppId, setActiveAppId] = useState<string>(APP_SECURITY_GUIDES[0].id);

  const activeAppGuide = useMemo(
    () => APP_SECURITY_GUIDES.find((g) => g.id === activeAppId) || APP_SECURITY_GUIDES[0],
    [activeAppId],
  );

  const checkedMap = useMemo(() => {
    if (!externalCompletedIds) return localCheckedMap;
    const map: Record<string, boolean> = {};
    for (const id of externalCompletedIds) map[id] = true;
    return map;
  }, [externalCompletedIds, localCheckedMap]);

  const toggleItem = (id: string) => {
    if (onToggleExternal) {
      onToggleExternal(id);
      return;
    }
    setLocalCheckedMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      saveChecklistState(next);
      return next;
    });
  };

  const resetAll = () => {
    if (onToggleExternal) {
      for (const id of externalCompletedIds || []) {
        onToggleExternal(id);
      }
      return;
    }
    setLocalCheckedMap({});
    saveChecklistState({});
  };

  const totalCount = ACCOUNT_CHECKLIST_ITEMS.length;
  const completedCount = useMemo(
    () => ACCOUNT_CHECKLIST_ITEMS.filter((item) => Boolean(checkedMap[item.id])).length,
    [checkedMap],
  );
  const progressPct = Math.round((completedCount / totalCount) * 100);

  const essentialItems = ACCOUNT_CHECKLIST_ITEMS.filter((i) => i.priority === "essential");
  const essentialDone = essentialItems.filter((i) => Boolean(checkedMap[i.id])).length;

  const visibleItems = useMemo(() => {
    if (categoryFilter === "all") return ACCOUNT_CHECKLIST_ITEMS;
    return ACCOUNT_CHECKLIST_ITEMS.filter((item) => item.category === categoryFilter);
  }, [categoryFilter]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      {/* Header & Progress */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            حماية شاملة · واتساب · تيليجرام · فيسبوك · إنستجرام · Gmail · البنوك · GitHub
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            مركز حماية الحسابات والتطبيقات
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            إعدادات دقيقة خطوة بخطوة لتأمين واتساب وبقية حساباتك اليومية، مع قائمة فحص تفاعلية وخطة طوارئ فورية عند الاشتباه في اختراق.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 shrink-0">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">الخطوات المكتملة</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {completedCount} / {totalCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">الأساسيات</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {essentialDone} / {essentialItems.length}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة تعيين</span>
          </button>
        </div>
      </div>

      {/* App-by-App Security Guides (WhatsApp, Telegram, Meta, Google, Banking, TikTok, GitHub) */}
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-blue-700 dark:text-sky-400 shrink-0" />
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            دليل تأمين واتساب وأشهر التطبيقات
          </h2>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {APP_SECURITY_GUIDES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveAppId(g.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeAppId === g.id
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-sky-600 dark:border-sky-600"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300"
              }`}
            >
              {g.shortName}
            </button>
          ))}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4 space-y-1.5">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">{activeAppGuide.name}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeAppGuide.threatSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeAppGuide.settingsSteps.map((s, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {idx + 1}. {s.title}
                </p>
                <p className="text-xs font-medium text-blue-700 dark:text-sky-400">{s.path}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.detail}</p>
              </div>
            ))}
          </div>

          <div className="p-5 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
            <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300">
              أشهر حيل الاحتيال على {activeAppGuide.shortName} (احذر منها!)
            </h4>
            <ul className="list-disc pr-5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeAppGuide.commonScams.map((scam, i) => (
                <li key={i}>{scam}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Progress Bar & Quick Tools Links */}
      <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-10">
        <div className="flex items-center justify-between text-sm">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">قائمة الفحص التفاعلية الشاملة</h2>
          <span className="font-bold tabular-nums text-blue-700 dark:text-sky-400">{progressPct}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-blue-700 dark:bg-sky-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex flex-wrap gap-3 pt-1 text-xs">
          <button
            type="button"
            onClick={() => onOpenTool("url")}
            className="text-blue-700 dark:text-sky-400 hover:underline font-medium cursor-pointer"
          >
            افحص وتتبع أي رابط مشبوه ←
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenTool("password")}
            className="text-blue-700 dark:text-sky-400 hover:underline font-medium cursor-pointer"
          >
            افحص قوة وتسريب كلمة مرورك ←
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenTool("phishing")}
            className="text-blue-700 dark:text-sky-400 hover:underline font-medium cursor-pointer"
          >
            حلّل رسالة واتساب مشبوهة ←
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryFilter(cat.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === cat.id
                ? "bg-slate-900 text-white dark:bg-sky-600"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Checklist Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleItems.map((item) => {
          const done = Boolean(checkedMap[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className={`text-right p-5 rounded-xl border transition-colors flex items-start gap-4 cursor-pointer ${
                done
                  ? "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <span
                className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 border transition-colors ${
                  done
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950"
                }`}
              >
                {done && <Check className="w-3.5 h-3.5" />}
              </span>
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {item.categoryLabel} · {PRIORITY_TEXT[item.priority]}
                </p>
                <h3
                  className={`text-sm font-bold leading-snug ${
                    done ? "line-through text-slate-500 dark:text-slate-400" : "text-slate-900 dark:text-white"
                  }`}
                >
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Emergency Breach Response Guide */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-10 space-y-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              ماذا تفعل فوراً إذا اشتبهت في اختراق حسابك؟
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              اتّبع هذه الخطوات بالترتيب لاستعادة السيطرة وتقليل أي ضرر محتمل خلال الدقائق الأولى.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {EMERGENCY_STEPS.map((s) => (
            <div
              key={s.step}
              className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
            >
              <p className="text-xs font-mono font-bold text-red-700 dark:text-red-400 tabular-nums">
                {s.step}
              </p>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{s.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
