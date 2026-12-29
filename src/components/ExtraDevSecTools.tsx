import { useMemo, useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import {
  COMMON_PORTS,
  HTTP_STATUS_CODES,
  analyzeSecurityLogs,
  computeLineDiff,
  explainCronArabic,
  jsonToTypeScriptInterface,
  sortJsonKeysDeep,
  testRegexSafely,
} from "../utils/devAndSecTools";

function MiniCopy({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        } catch {
          // ignore
        }
      }}
      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
    >
      {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
      <span>{copied ? "نُسخ" : "نسخ"}</span>
    </button>
  );
}

const REGEX_PRESETS = [
  { label: "بريد إلكتروني", pattern: "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}", sample: "تواصل عبر admin@madar.dev أو support@example.com" },
  { label: "عنوان IPv4", pattern: "\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b", sample: "فشل الدخول من 45.33.12.9 و 192.168.1.10" },
  { label: "روابط HTTP/S", pattern: "https?://[^\\s]+", sample: "افحص https://madar.dev/tools ولا تفتح http://login-fake.xyz" },
  { label: "كلمة مرور قوية", pattern: "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{12,}$", sample: "Orbit#2026!Safe" },
];

export function RegexLabTool() {
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState("g");
  const [sample, setSample] = useState(REGEX_PRESETS[0].sample);

  const result = useMemo(() => testRegexSafely(pattern, flags, sample), [pattern, flags, sample]);

  // Render safe highlighted React spans (never innerHTML)
  const highlightedParts = useMemo(() => {
    if (!result.valid || !result.matches.length) return [<span key="raw">{sample}</span>];
    const parts: React.ReactNode[] = [];
    let cursor = 0;
    result.matches.forEach((m, i) => {
      if (m.index > cursor) {
        parts.push(<span key={`t_${i}`}>{sample.slice(cursor, m.index)}</span>);
      }
      parts.push(
        <mark
          key={`m_${i}`}
          className="bg-amber-200 dark:bg-amber-500/40 text-slate-900 dark:text-white rounded px-0.5"
        >
          {sample.slice(m.index, m.end)}
        </mark>,
      );
      cursor = m.end;
    });
    if (cursor < sample.length) parts.push(<span key="tail">{sample.slice(cursor)}</span>);
    return parts;
  }, [result, sample]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {REGEX_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setPattern(p.pattern);
              setSample(p.sample);
            }}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 hover:border-blue-600 cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">التعبير النمطي (Pattern)</label>
          <input
            dir="ltr"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Flags</label>
          <input
            dir="ltr"
            value={flags}
            onChange={(e) => setFlags(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm"
          />
        </div>
      </div>

      {result.redosWarning && (
        <p className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
          {result.redosWarning}
        </p>
      )}
      {!result.valid && (
        <p className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {result.error}
        </p>
      )}

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">النص التجريبي</label>
        <textarea
          rows={3}
          value={sample}
          onChange={(e) => setSample(e.target.value)}
          className="w-full p-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
        />
      </div>

      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
        <p className="text-xs font-semibold text-slate-500">
          معاينة التطابقات ({result.matches.length})
        </p>
        <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">{highlightedParts}</div>
      </div>
    </div>
  );
}

export function JsonAndDiffTool() {
  const [subTab, setSubTab] = useState<"json" | "diff">("json");
  const [jsonText, setJsonText] = useState('{\n  "user": "ahmed",\n  "role": "developer",\n  "skills": ["JS", "Python", "Security"],\n  "mfaEnabled": true\n}');
  const [jsonOutput, setJsonOutput] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  const [leftText, setLeftText] = useState("const query = \"SELECT * FROM users WHERE id = \" + id;\nres.send(\"<div>\" + name + \"</div>\");");
  const [rightText, setRightText] = useState("const result = await db.query(\"SELECT * FROM users WHERE id = $1\", [id]);\nres.json({ name: result.rows[0]?.name });");

  const diffRows = useMemo(() => computeLineDiff(leftText, rightText), [leftText, rightText]);

  const runJsonAction = (kind: "format" | "minify" | "sort" | "ts") => {
    setJsonError(null);
    if (kind === "ts") {
      const conv = jsonToTypeScriptInterface(jsonText);
      if (!conv.ok) setJsonError(conv.error || "JSON غير صالح");
      else setJsonOutput(conv.code);
      return;
    }
    try {
      const parsed = JSON.parse(jsonText);
      if (kind === "format") setJsonOutput(JSON.stringify(parsed, null, 2));
      if (kind === "minify") setJsonOutput(JSON.stringify(parsed));
      if (kind === "sort") setJsonOutput(JSON.stringify(sortJsonKeysDeep(parsed), null, 2));
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "خطأ في صيغة JSON.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
        {(
          [
            ["json", "منسق JSON ومولد TypeScript"],
            ["diff", "مقارنة الكود (Diff)"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === id ? "bg-white dark:bg-slate-900 shadow-sm" : "text-slate-600 dark:text-slate-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === "json" ? (
        <div className="space-y-4">
          <textarea
            dir="ltr"
            rows={7}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            className="w-full p-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => runJsonAction("format")} className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 cursor-pointer">تنسيق (Prettify)</button>
            <button type="button" onClick={() => runJsonAction("minify")} className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">ضغط (Minify)</button>
            <button type="button" onClick={() => runJsonAction("sort")} className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">ترتيب المفاتيح</button>
            <button type="button" onClick={() => runJsonAction("ts")} className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-sky-600 text-white cursor-pointer">تحويل إلى TypeScript Interface</button>
          </div>
          {jsonError && <p className="text-xs text-red-600 dark:text-red-400">{jsonError}</p>}
          {jsonOutput && (
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950 text-slate-100">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs">
                <span>الناتج</span>
                <MiniCopy text={jsonOutput} />
              </div>
              <pre dir="ltr" className="p-4 text-xs font-mono overflow-x-auto">{jsonOutput}</pre>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">النص القديم (Before)</label>
              <textarea
                dir="ltr"
                rows={5}
                value={leftText}
                onChange={(e) => setLeftText(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">النص الجديد (After)</label>
              <textarea
                dir="ltr"
                rows={5}
                value={rightText}
                onChange={(e) => setRightText(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs"
              />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden font-mono text-xs" dir="ltr">
            {diffRows.map((row, idx) => (
              <div
                key={idx}
                className={`px-3 py-1.5 flex gap-3 whitespace-pre-wrap break-all ${
                  row.type === "added"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : row.type === "removed"
                      ? "bg-red-500/15 text-red-700 dark:text-red-300"
                      : "bg-slate-50/50 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300"
                }`}
              >
                <span className="w-4 shrink-0 font-bold">{row.type === "added" ? "+" : row.type === "removed" ? "-" : " "}</span>
                <span>{row.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CronChmodTool() {
  const [perms, setPerms] = useState({
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    other: { r: true, w: false, x: true },
  });
  const [cron, setCron] = useState("0 3 * * *");

  const octal = (p: { r: boolean; w: boolean; x: boolean }) => (p.r ? 4 : 0) + (p.w ? 2 : 0) + (p.x ? 1 : 0);
  const sym = (p: { r: boolean; w: boolean; x: boolean }) => `${p.r ? "r" : "-"}${p.w ? "w" : "-"}${p.x ? "x" : "-"}`;
  const numeric = `${octal(perms.owner)}${octal(perms.group)}${octal(perms.other)}`;
  const symbolic = `-${sym(perms.owner)}${sym(perms.group)}${sym(perms.other)}`;
  const cronInfo = useMemo(() => explainCronArabic(cron), [cron]);

  return (
    <div className="space-y-8">
      {/* chmod calculator */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">حاسبة صلاحيات Linux (chmod)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {(
            [
              ["owner", "المالك (Owner)"],
              ["group", "المجموعة (Group)"],
              ["other", "الآخرون (Others)"],
            ] as const
          ).map(([role, label]) => (
            <div key={role} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="font-bold text-sm">{label}</p>
              {(
                [
                  ["r", "قراءة (Read = 4)"],
                  ["w", "كتابة (Write = 2)"],
                  ["x", "تنفيذ (Execute = 1)"],
                ] as const
              ).map(([bit, bitLabel]) => (
                <label key={bit} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={perms[role][bit]}
                    onChange={(e) =>
                      setPerms((prev) => ({
                        ...prev,
                        [role]: { ...prev[role], [bit]: e.target.checked },
                      }))
                    }
                    className="accent-blue-700 w-4 h-4"
                  />
                  <span>{bitLabel}</span>
                </label>
              ))}
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-slate-950 text-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="font-mono text-sm flex items-center gap-5" dir="ltr">
            <span className="text-sky-400 font-bold">chmod {numeric} file</span>
            <span className="text-slate-400">{symbolic}</span>
          </div>
          <MiniCopy text={`chmod ${numeric} filename`} />
        </div>

        {numeric === "777" && (
          <p className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            تحذير أمني خطير: الصلاحية 777 تمنح أي مستخدم على الخادم حق القراءة والتعديل والتنفيذ — تجنبها تماماً واستخدم 644 للملفات و755 للمجلدات أو 600 للمفاتيح.
          </p>
        )}
      </div>

      {/* Cron explainer */}
      <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">محلل جدول المهام (Cron Expression)</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            dir="ltr"
            value={cron}
            onChange={(e) => setCron(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-sm"
          />
          <div className="flex flex-wrap gap-1.5">
            {["*/15 * * * *", "0 3 * * *", "0 9 * * 1"].map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setCron(ex)}
                className="px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
        <p className={`text-sm font-medium ${cronInfo.valid ? "text-blue-700 dark:text-sky-400" : "text-red-600"}`}>
          {cronInfo.summary}
        </p>
        {cronInfo.valid && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {cronInfo.parts.map((part) => (
              <div key={part.label} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                <p className="font-mono text-base font-bold" dir="ltr">{part.value}</p>
                <p className="text-[11px] text-slate-500 mt-1">{part.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function HttpPortsRefTool() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const codes = HTTP_STATUS_CODES.filter((c) => !q || `${c.code} ${c.name} ${c.desc}`.toLowerCase().includes(q));
  const ports = COMMON_PORTS.filter((p) => !q || `${p.port} ${p.service} ${p.risk}`.toLowerCase().includes(q));

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن كود HTTP مثل 403 أو منفذ مثل 22 أو 6379..."
          className="w-full pr-10 pl-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
        />
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">أكواد حالة HTTP وملاحظاتها الأمنية</h3>
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500">
              <tr>
                <th className="p-2.5 text-right">الكود</th>
                <th className="p-2.5 text-right">المعنى</th>
                <th className="p-2.5 text-right">ملاحظة الأمان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {codes.map((c) => (
                <tr key={c.code}>
                  <td className="p-2.5 font-mono font-bold text-blue-700 dark:text-sky-400 whitespace-nowrap" dir="ltr">{c.code} {c.name}</td>
                  <td className="p-2.5">{c.desc}</td>
                  <td className="p-2.5 text-slate-600 dark:text-slate-400">{c.secNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">أشهر المنافذ (TCP/UDP) وإجراءات تأمينها</h3>
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500">
              <tr>
                <th className="p-2.5 text-right">المنفذ</th>
                <th className="p-2.5 text-right">الخدمة</th>
                <th className="p-2.5 text-right">التوصية الأمنية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {ports.map((p) => (
                <tr key={p.port}>
                  <td className="p-2.5 font-mono font-bold whitespace-nowrap" dir="ltr">{p.port} ({p.proto})</td>
                  <td className="p-2.5 font-mono font-semibold" dir="ltr">{p.service}</td>
                  <td className="p-2.5 text-slate-600 dark:text-slate-400">{p.risk}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const SAMPLE_LOG = `45.33.12.9 - - [29/Dec/2026:12:01:02] "POST /login HTTP/1.1" 401 "-" "curl/8.0"
45.33.12.9 - - [29/Dec/2026:12:01:04] "POST /login HTTP/1.1" 401 "-" "curl/8.0"
45.33.12.9 - - [29/Dec/2026:12:01:06] "POST /login HTTP/1.1" 401 "-" "curl/8.0"
185.20.4.12 - - [29/Dec/2026:12:02:11] "GET /.env HTTP/1.1" 404 "-" "nikto/2.1"
103.10.22.5 - - [29/Dec/2026:12:03:00] "GET /product?id=1' OR 1=1-- HTTP/1.1" 403 "-" "sqlmap/1.7"
192.168.1.44 - - [29/Dec/2026:12:03:20] "GET /index.html HTTP/1.1" 200 "-" "Mozilla/5.0"`;

export function LogAnalyzerTool() {
  const [logs, setLogs] = useState(SAMPLE_LOG);
  const analysis = useMemo(() => analyzeSecurityLogs(logs), [logs]);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
            ألصق سجلات Nginx / Apache / Auth لتحليلها محلياً داخل المتصفح
          </label>
          <button
            type="button"
            onClick={() => setLogs(SAMPLE_LOG)}
            className="text-xs text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
          >
            تحميل مثال هجمات
          </button>
        </div>
        <textarea
          dir="ltr"
          rows={6}
          value={logs}
          onChange={(e) => setLogs(e.target.value)}
          className="w-full p-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">إجمالي الأسطر</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{analysis.totalLines}</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">تنبيهات مرصودة</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums mt-1">{analysis.alerts.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">محاولات 401/403</p>
          <p className="text-2xl font-bold text-amber-600 tabular-nums mt-1">
            {(analysis.statusCounts["401"] || 0) + (analysis.statusCounts["403"] || 0)}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">عناوين IP الفريدة</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{analysis.topIps.length}</p>
        </div>
      </div>

      {analysis.alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">الأنماط المشبوهة المكتشفة</h3>
          {analysis.alerts.map((al, i) => (
            <div key={i} className="p-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-red-700 dark:text-red-400">{al.category}</span>
                <span className="font-mono text-slate-500">Line {al.line}</span>
              </div>
              <p dir="ltr" className="font-mono text-slate-700 dark:text-slate-300 break-all">{al.snippet}</p>
            </div>
          ))}
        </div>
      )}

      {analysis.topIps.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">أكثر عناوين IP نشاطاً وفشلاً</h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500">
                <tr>
                  <th className="p-2.5 text-right">عنوان IP</th>
                  <th className="p-2.5 text-right">الطلبات</th>
                  <th className="p-2.5 text-right">الأخطاء / الفشل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {analysis.topIps.map((row) => (
                  <tr key={row.ip}>
                    <td className="p-2.5 font-mono font-bold" dir="ltr">{row.ip}</td>
                    <td className="p-2.5 tabular-nums">{row.count}</td>
                    <td className={`p-2.5 tabular-nums font-bold ${row.failures >= 3 ? "text-red-600 dark:text-red-400" : ""}`}>
                      {row.failures}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
