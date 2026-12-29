// Pure client-side programming & cybersecurity utilities (zero innerHTML / eval)

export interface RegexTestResult {
  valid: boolean;
  error?: string;
  redosWarning?: string;
  matches: Array<{ index: number; end: number; match: string; groups: string[] }>;
}

export function testRegexSafely(pattern: string, flags: string, text: string): RegexTestResult {
  if (!pattern) return { valid: true, matches: [] };
  if (pattern.length > 300) {
    return { valid: false, error: "التعبير النمطي طويل جداً (الحد الأقصى 300 حرف).", matches: [] };
  }

  let redosWarning: string | undefined;
  if (/\((?:[^()]|\([^()]*\))*[+*]\)[+*{]/.test(pattern)) {
    redosWarning = "تحذير أداء (ReDoS): تم رصد مُكرر متداخل قد يبطئ المعالجة على النصوص الطويلة.";
  }

  try {
    const uniqueFlags = Array.from(new Set(flags.replace(/[^gimsuy]/g, "").split(""))).join("");
    const safeFlags = uniqueFlags.includes("g") ? uniqueFlags : uniqueFlags + "g";
    const regex = new RegExp(pattern, safeFlags);
    const matches: RegexTestResult["matches"] = [];
    let guard = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null && guard < 200) {
      guard += 1;
      matches.push({
        index: m.index,
        end: m.index + m[0].length,
        match: m[0],
        groups: m.slice(1).map((g) => (g === undefined ? "" : g)),
      });
      if (m[0].length === 0) regex.lastIndex += 1;
      if (!uniqueFlags.includes("g")) break;
    }
    return { valid: true, matches, redosWarning };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "صيغة التعبير النمطي غير صحيحة.",
      matches: [],
    };
  }
}

export function jsonToTypeScriptInterface(rawJson: string, rootName = "RootData"): { ok: boolean; code: string; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    const inferType = (val: unknown, indent: number): string => {
      if (val === null) return "null";
      if (Array.isArray(val)) {
        if (val.length === 0) return "unknown[]";
        const firstType = inferType(val[0], indent);
        return `${firstType}[]`;
      }
      if (typeof val === "object") {
        const entries = Object.entries(val as Record<string, unknown>);
        if (entries.length === 0) return "Record<string, unknown>";
        const pad = "  ".repeat(indent + 1);
        const closePad = "  ".repeat(indent);
        const fields = entries.map(([k, v]) => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          return `${pad}${safeKey}: ${inferType(v, indent + 1)};`;
        });
        return `{\n${fields.join("\n")}\n${closePad}}`;
      }
      return typeof val;
    };
    const body = inferType(parsed, 0);
    const code = body.startsWith("{") ? `export interface ${rootName} ${body}` : `export type ${rootName} = ${body};`;
    return { ok: true, code };
  } catch (err) {
    return { ok: false, code: "", error: err instanceof Error ? err.message : "JSON غير صالح." };
  }
}

export function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonKeysDeep);
  if (value && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortJsonKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export interface DiffRow {
  type: "same" | "added" | "removed";
  leftLine?: number;
  rightLine?: number;
  text: string;
}

export function computeLineDiff(leftText: string, rightText: string): DiffRow[] {
  const a = leftText.split(/\r?\n/);
  const b = rightText.split(/\r?\n/);
  // Simple LCS diff capped safely for browser responsiveness
  if (a.length * b.length > 40000) {
    const rows: DiffRow[] = [];
    const max = Math.max(a.length, b.length);
    for (let i = 0; i < max; i++) {
      if (a[i] === b[i]) {
        rows.push({ type: "same", leftLine: i + 1, rightLine: i + 1, text: a[i] ?? "" });
      } else {
        if (i < a.length) rows.push({ type: "removed", leftLine: i + 1, text: a[i] });
        if (i < b.length) rows.push({ type: "added", rightLine: i + 1, text: b[i] });
      }
    }
    return rows;
  }

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      rows.push({ type: "same", leftLine: i + 1, rightLine: j + 1, text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ type: "removed", leftLine: i + 1, text: a[i] });
      i += 1;
    } else {
      rows.push({ type: "added", rightLine: j + 1, text: b[j] });
      j += 1;
    }
  }
  while (i < m) {
    rows.push({ type: "removed", leftLine: i + 1, text: a[i] });
    i += 1;
  }
  while (j < n) {
    rows.push({ type: "added", rightLine: j + 1, text: b[j] });
    j += 1;
  }
  return rows;
}

export function explainCronArabic(expr: string): { valid: boolean; summary: string; parts: Array<{ label: string; value: string }> } {
  const tokens = expr.trim().split(/\s+/);
  if (tokens.length !== 5) {
    return {
      valid: false,
      summary: "يجب أن يحتوي تعبير Cron على 5 حقول مفصولة بمسافة (دقيقة ساعة يوم شهر يوم_أسبوع).",
      parts: [],
    };
  }
  const [min, hour, dom, month, dow] = tokens;
  const explainField = (val: string, unit: string) => {
    if (val === "*") return `كل ${unit}`;
    if (/^\*\/(\d+)$/.test(val)) return `كل ${val.slice(2)} ${unit}`;
    if (/^\d+-\d+$/.test(val)) return `من ${val.replace("-", " إلى ")}`;
    if (/^\d+(,\d+)*$/.test(val)) return `عند ${val}`;
    return val;
  };
  return {
    valid: true,
    summary: `ينفَّذ: ${explainField(min, "دقيقة")} · ${explainField(hour, "ساعة")} · ${explainField(dom, "يوم")} · ${explainField(month, "شهر")} · ${explainField(dow, "يوم أسبوع")}`,
    parts: [
      { label: "الدقيقة (0-59)", value: min },
      { label: "الساعة (0-23)", value: hour },
      { label: "يوم الشهر (1-31)", value: dom },
      { label: "الشهر (1-12)", value: month },
      { label: "يوم الأسبوع (0-6)", value: dow },
    ],
  };
}

export interface LogAnalysisResult {
  totalLines: number;
  statusCounts: Record<string, number>;
  topIps: Array<{ ip: string; count: number; failures: number }>;
  alerts: Array<{ line: number; category: string; severity: "medium" | "high" | "critical"; snippet: string }>;
}

const LOG_ATTACK_PATTERNS: Array<{ category: string; severity: "medium" | "high" | "critical"; regex: RegExp }> = [
  { category: "محاولة حقن SQL (SQLi)", severity: "critical", regex: /(UNION\s+SELECT|OR\s+1\s*=\s*1|'\s*--|%27\s*OR|sleep\(\d+\))/i },
  { category: "محاولة حقن XSS", severity: "high", regex: /(<script|%3Cscript|onerror=|javascript:)/i },
  { category: "اختراق مسار الملفات (Path Traversal)", severity: "critical", regex: /(\.\.\/|\.\.\\|%2e%2e%2f|\/etc\/passwd)/i },
  { category: "فحص ملفات حساسة (.env / .git / wp-login)", severity: "high", regex: /(\/\.env|\/\.git|wp-login\.php|wp-admin|phpmyadmin|\/config\.php)/i },
  { category: "أداة فحص آلي مشبوهة (User-Agent)", severity: "medium", regex: /(sqlmap|nikto|nmap|acunetix|masscan|dirbuster|gobuster)/i },
];

export function analyzeSecurityLogs(rawLogs: string): LogAnalysisResult {
  const lines = rawLogs.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const statusCounts: Record<string, number> = {};
  const ipMap = new Map<string, { count: number; failures: number }>();
  const alerts: LogAnalysisResult["alerts"] = [];

  lines.forEach((line, idx) => {
    const ipMatch = line.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    const statusMatch = line.match(/\s([1-5]\d{2})(?:\s|$)/);
    const status = statusMatch?.[1];
    if (status) {
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    }
    if (ipMatch) {
      const ip = ipMatch[0];
      const entry = ipMap.get(ip) || { count: 0, failures: 0 };
      entry.count += 1;
      if (status === "401" || status === "403" || status === "404" || /failed\s+password|invalid\s+user/i.test(line)) {
        entry.failures += 1;
      }
      ipMap.set(ip, entry);
    }
    for (const pat of LOG_ATTACK_PATTERNS) {
      if (pat.regex.test(line) && alerts.length < 80) {
        alerts.push({
          line: idx + 1,
          category: pat.category,
          severity: pat.severity,
          snippet: line.trim().slice(0, 140),
        });
      }
    }
  });

  const topIps = Array.from(ipMap.entries())
    .map(([ip, stats]) => ({ ip, ...stats }))
    .sort((a, b) => b.failures - a.failures || b.count - a.count)
    .slice(0, 8);

  return { totalLines: lines.length, statusCounts, topIps, alerts };
}

export const HTTP_STATUS_CODES: Array<{ code: string; name: string; desc: string; secNote: string }> = [
  { code: "200", name: "OK", desc: "تم تنفيذ الطلب بنجاح.", secNote: "تأكد من عدم تسريب بيانات زائدة في الاستجابة." },
  { code: "201", name: "Created", desc: "تم إنشاء مورد جديد بنجاح.", secNote: "تحقق من ملكية المورد ومنع IDOR." },
  { code: "301", name: "Moved Permanently", desc: "إعادة توجيه دائمة لعنوان آخر.", secNote: "راقب الروابط الخارجية لتجنب Open Redirect." },
  { code: "400", name: "Bad Request", desc: "طلب غير صالح أو معلمات ناقصة.", secNote: "أعد رسائل خطأ واضحة دون كشف تفاصيل داخلية." },
  { code: "401", name: "Unauthorized", desc: "يتطلب تسجيل دخول أو رمز صالح.", secNote: "راقب تكرار 401 لاكتشاف هجمات التخمين." },
  { code: "403", name: "Forbidden", desc: "لا توجد صلاحية للوصول لهذا المورد.", secNote: "أعد 403/404 لكل المسارات المحمية من الخادم." },
  { code: "404", name: "Not Found", desc: "المورد غير موجود.", secNote: "تكراره بكثافة قد يشير لفحص ملفات أو مسارات." },
  { code: "429", name: "Too Many Requests", desc: "تجاوز حد الطلبات (Rate Limit).", secNote: "عنصر أساسي لمنع Brute-Force وDoS." },
  { code: "500", name: "Internal Server Error", desc: "خطأ داخلي في الخادم.", secNote: "لا تعرض Stack Trace للمستخدم في الإنتاج." },
  { code: "502", name: "Bad Gateway", desc: "استجابة غير صالحة من خادم وسيط.", secNote: "شائع عند فشل API خارجي أو proxy." },
];

export const COMMON_PORTS: Array<{ port: string; proto: string; service: string; risk: string }> = [
  { port: "21", proto: "TCP", service: "FTP", risk: "غير مشفر — استبدله بـ SFTP (22)." },
  { port: "22", proto: "TCP", service: "SSH", risk: "استخدم مفاتيح SSH وعطّل دخول root بكلمة مرور." },
  { port: "25", proto: "TCP", service: "SMTP", risk: "تأكد من ضبط SPF/DKIM/DMARC لمنع الانتحال." },
  { port: "53", proto: "TCP/UDP", service: "DNS", risk: "امنع DNS Recursion العام لتفادي التضخيم." },
  { port: "80", proto: "TCP", service: "HTTP", risk: "حوّل جميع الطلبات فوراً إلى HTTPS (443)." },
  { port: "443", proto: "TCP", service: "HTTPS", risk: "فعّل TLS 1.2/1.3 وترويسة HSTS." },
  { port: "3306", proto: "TCP", service: "MySQL", risk: "لا تكشفه للإنترنت العام أبداً." },
  { port: "5432", proto: "TCP", service: "PostgreSQL", risk: "قيّد الوصول بشبكة داخلية أو VPN." },
  { port: "6379", proto: "TCP", service: "Redis", risk: "يجب تفعيل كلمة مرور ومنع الوصول العام." },
  { port: "27017", proto: "TCP", service: "MongoDB", risk: "فعّل المصادقة والوصول الداخلي فقط." },
];
