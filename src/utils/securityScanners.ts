import type { RiskLevel } from "../types/app";

// ---------- Password Strength Analyzer ----------
export interface PasswordAnalysis {
  score: number; // 0-100
  level: RiskLevel;
  label: string;
  entropyBits: number;
  length: number;
  poolSize: number;
  checks: {
    length12: boolean;
    lowercase: boolean;
    uppercase: boolean;
    digits: boolean;
    symbols: boolean;
    noCommon: boolean;
    noSequence: boolean;
    noRepeats: boolean;
  };
  crackTimeOnline: string;
  crackTimeOfflineGpu: string;
  tips: string[];
}

const COMMON_WEAK_PASSWORDS = new Set([
  "123456",
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password123",
  "qwerty",
  "qwerty123",
  "admin",
  "admin123",
  "iloveyou",
  "welcome",
  "abc123",
  "letmein",
  "monkey",
  "football",
  "000000",
  "111111",
  "p@ssw0rd",
  "pass1234",
  "egypt123",
  "cairo123",
  "ahmed123",
  "mohamed123",
]);

function formatDurationAr(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0.01) return "أقل من ثانية";
  if (seconds < 60) return `${Math.round(seconds)} ثانية`;
  const mins = seconds / 60;
  if (mins < 60) return `${Math.round(mins)} دقيقة`;
  const hours = mins / 60;
  if (hours < 24) return `${Math.round(hours)} ساعة`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)} يوم`;
  const months = days / 30;
  if (months < 12) return `${Math.round(months)} شهر`;
  const years = days / 365.25;
  if (years < 1000) return `${Math.round(years)} سنة`;
  if (years < 1_000_000) return `${Math.round(years / 1000)} ألف سنة`;
  if (years < 1_000_000_000) return `${Math.round(years / 1_000_000)} مليون سنة`;
  return "أكثر من مليار سنة";
}

function hasSequentialPattern(pw: string): boolean {
  const lower = pw.toLowerCase();
  const sequences = [
    "abcdefghijklmnopqrstuvwxyz",
    "0123456789",
    "qwertyuiop",
    "asdfghjkl",
    "zxcvbnm",
  ];
  for (const seq of sequences) {
    for (let i = 0; i <= seq.length - 4; i++) {
      const slice = seq.slice(i, i + 4);
      const rev = slice.split("").reverse().join("");
      if (lower.includes(slice) || lower.includes(rev)) return true;
    }
  }
  return false;
}

export function analyzePasswordStrength(password: string): PasswordAnalysis {
  const length = password.length;
  const lowercase = /[a-z]/.test(password);
  const uppercase = /[A-Z]/.test(password);
  const digits = /\d/.test(password);
  const symbols = /[^A-Za-z0-9\s]/.test(password);
  const hasArabicOrUnicode = /[^\x00-\x7F]/.test(password);

  let poolSize = 0;
  if (lowercase) poolSize += 26;
  if (uppercase) poolSize += 26;
  if (digits) poolSize += 10;
  if (symbols) poolSize += 32;
  if (/\s/.test(password)) poolSize += 1;
  if (hasArabicOrUnicode) poolSize += 36;

  const lower = password.toLowerCase().trim();
  const noCommon = !COMMON_WEAK_PASSWORDS.has(lower);
  const noSequence = !hasSequentialPattern(password);
  const noRepeats = !/(.)\1\1/.test(password);

  let effectiveEntropy = poolSize > 0 && length > 0 ? length * Math.log2(poolSize) : 0;
  if (!noCommon) effectiveEntropy = Math.min(effectiveEntropy, 16);
  if (!noSequence) effectiveEntropy = Math.max(0, effectiveEntropy - 14);
  if (!noRepeats) effectiveEntropy = Math.max(0, effectiveEntropy - 10);

  const entropyBits = Math.round(effectiveEntropy * 10) / 10;
  const combinations = Math.pow(2, Math.min(entropyBits, 120));
  const crackTimeOnline = formatDurationAr(combinations / 10); // ~10 req/s throttled online
  const crackTimeOfflineGpu = formatDurationAr(combinations / 10_000_000_000); // ~10B guesses/s GPU rig

  let score = Math.min(100, Math.round((entropyBits / 92) * 100));
  if (length < 8) score = Math.min(score, 32);
  if (!noCommon) score = Math.min(score, 12);

  let level: RiskLevel = "critical";
  let label = "ضعيفة جداً";
  if (score >= 82) {
    level = "safe";
    label = "قوية جداً";
  } else if (score >= 62) {
    level = "low";
    label = "جيدة";
  } else if (score >= 40) {
    level = "medium";
    label = "متوسطة";
  } else if (score >= 20) {
    level = "high";
    label = "ضعيفة";
  }

  const tips: string[] = [];
  if (length < 12) tips.push("اجعل طول كلمة المرور 12 إلى 16 حرفاً على الأقل.");
  if (!uppercase || !lowercase) tips.push("ادمج بين الحروف الكبيرة والصغيرة.");
  if (!digits) tips.push("أضف أرقاماً غير مرتبطة بتاريخ ميلادك أو رقم هاتفك.");
  if (!symbols) tips.push("أضف رموزاً خاصة مثل ! @ # % * لزيادة التعقيد.");
  if (!noCommon) tips.push("هذه الكلمة من أشهر الكلمات المخترقة عالمياً — استبدلها فوراً.");
  if (!noSequence) tips.push("تجنب التسلسلات المتوقعة مثل 1234 أو abcd أو qwerty.");
  if (!noRepeats) tips.push("تجنب تكرار نفس الحرف أو الرقم ثلاث مرات متتالية.");

  return {
    score,
    level,
    label,
    entropyBits,
    length,
    poolSize,
    checks: {
      length12: length >= 12,
      lowercase,
      uppercase,
      digits,
      symbols,
      noCommon,
      noSequence,
      noRepeats,
    },
    crackTimeOnline,
    crackTimeOfflineGpu,
    tips,
  };
}

// ---------- Web Crypto Helpers ----------
export async function hashTextHex(
  text: string,
  algorithm: "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512",
): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest(algorithm, data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function encodeBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export function decodeBase64Utf8(input: string): string {
  const normalized = input.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLen);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

// ---------- CSPRNG Password / Passphrase / Token Generator ----------
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?";
const AMBIGUOUS = /[O0Il1]/g;

const PASSPHRASE_WORDS = [
  "cedar", "shield", "harbor", "orbit", "beacon", "falcon", "summit", "vector",
  "anchor", "quartz", "prism", "lantern", "signal", "bridge", "kernel", "matrix",
  "compass", "cipher", "horizon", "breeze", "canvas", "marble", "river", "shadow",
  "forest", "cobalt", "silver", "copper", "zenith", "packet", "portal", "socket",
  "castle", "mirror", "planet", "meadow", "voyage", "ripple", "timber", "beacon",
  "vertex", "module", "window", "garden", "island", "aurora", "desert", "canyon",
  "shield", "ledger", "falcon", "beacon", "nimbus", "quartz", "sparrow", "atlas",
  "thread", "buffer", "origin", "sector", "tunnel", "bronze", "granite", "pepper",
];

function secureRandomInt(max: number): number {
  const limit = Math.floor(0xffffffff / max) * max;
  const buf = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

export function generateSecurePassword(opts: {
  length: number;
  lowercase: boolean;
  uppercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}): string {
  const pools: string[] = [];
  if (opts.lowercase) pools.push(opts.excludeAmbiguous ? LOWER.replace(AMBIGUOUS, "") : LOWER);
  if (opts.uppercase) pools.push(opts.excludeAmbiguous ? UPPER.replace(AMBIGUOUS, "") : UPPER);
  if (opts.digits) pools.push(opts.excludeAmbiguous ? DIGITS.replace(AMBIGUOUS, "") : DIGITS);
  if (opts.symbols) pools.push(SYMBOLS);

  if (!pools.length) pools.push(LOWER, DIGITS);

  const combined = pools.join("");
  const length = Math.max(8, Math.min(64, opts.length));
  const chars: string[] = [];

  // Guarantee at least one char from each selected pool
  for (const pool of pools) {
    if (chars.length < length) {
      chars.push(pool[secureRandomInt(pool.length)]);
    }
  }
  while (chars.length < length) {
    chars.push(combined[secureRandomInt(combined.length)]);
  }

  // Fisher-Yates shuffle with CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join("");
}

export function generatePassphrase(wordCount = 5, separator = "-"): string {
  const count = Math.max(3, Math.min(10, wordCount));
  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    words.push(PASSPHRASE_WORDS[secureRandomInt(PASSPHRASE_WORDS.length)]);
  }
  const num = secureRandomInt(90) + 10;
  return `${words.join(separator)}${separator}${num}`;
}

export function generateApiToken(bytes = 32, encoding: "hex" | "base64url" = "hex"): string {
  const buf = new Uint8Array(Math.max(16, Math.min(64, bytes)));
  crypto.getRandomValues(buf);
  if (encoding === "hex") {
    return Array.from(buf)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let binary = "";
  for (const b of buf) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ---------- URL & Phishing Heuristic Inspector ----------
export interface UrlInspectionResult {
  valid: boolean;
  normalizedUrl: string;
  hostname: string;
  protocol: string;
  score: number; // 0 (safe) to 100 (very risky)
  riskLevel: RiskLevel;
  findings: Array<{ severity: "info" | "medium" | "high" | "critical"; title: string; detail: string }>;
  trackingParams: string[];
}

const SUSPICIOUS_TLDS = new Set([
  ".zip", ".mov", ".top", ".xyz", ".click", ".loan", ".work", ".gq", ".tk", ".ml", ".cf", ".ga", ".rest", ".support", ".buzz",
]);

const URL_SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rebrand.ly", "shorturl.at", "cutt.ly",
]);

const KNOWN_BRANDS = [
  "paypal", "google", "microsoft", "apple", "amazon", "facebook", "instagram",
  "whatsapp", "netflix", "linkedin", "github", "binance", "coinbase", "bank", "visa", "mastercard",
];

function looksLikeHomograph(host: string): boolean {
  const replaced = host
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/rn/g, "m");
  if (replaced === host) return false;
  return KNOWN_BRANDS.some((b) => replaced.includes(b) && !host.includes(b));
}

export function inspectUrlPhishing(rawInput: string): UrlInspectionResult {
  const trimmed = rawInput.trim();
  const findings: UrlInspectionResult["findings"] = [];

  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: "",
      hostname: "",
      protocol: "",
      score: 0,
      riskLevel: "safe",
      findings: [],
      trackingParams: [],
    };
  }

  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      normalizedUrl: trimmed,
      hostname: "",
      protocol: trimmed.split(":")[0].toLowerCase() + ":",
      score: 100,
      riskLevel: "critical",
      findings: [
        {
          severity: "critical",
          title: "مخطط رابط خطير جداً",
          detail: "هذا الرابط يستخدم بروتوكولاً قابلاً لتنفيذ أوامر أو سكربتات ضارة داخل المتصفح.",
        },
      ],
      trackingParams: [],
    };
  }

  const withScheme = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      valid: false,
      normalizedUrl: trimmed,
      hostname: "",
      protocol: "",
      score: 0,
      riskLevel: "medium",
      findings: [{ severity: "medium", title: "صيغة الرابط غير صحيحة", detail: "تأكد من كتابة الرابط بشكل كامل وصحيح." }],
      trackingParams: [],
    };
  }

  const host = parsed.hostname.toLowerCase();
  let riskScore = 0;

  if (parsed.protocol === "http:") {
    riskScore += 22;
    findings.push({
      severity: "medium",
      title: "اتصال غير مشفر (HTTP)",
      detail: "الرابط لا يستخدم HTTPS مما يجعل البيانات عرضة للتنصت والتعديل أثناء النقل.",
    });
  } else {
    findings.push({
      severity: "info",
      title: "يستخدم بروتوكول HTTPS",
      detail: "الاتصال مشفّر بالنقل، لكن وجود HTTPS وحده لا يضمن أن الموقع غير مزيف.",
    });
  }

  if (parsed.username || parsed.password || trimmed.includes("@")) {
    riskScore += 35;
    findings.push({
      severity: "critical",
      title: "وجود رمز @ داخل الرابط",
      detail: "يُستخدم أحياناً لخداع المستخدم وإخفاء النطاق الحقيقي الذي سينتقل إليه المتصفح.",
    });
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[")) {
    riskScore += 32;
    findings.push({
      severity: "high",
      title: "استخدام عنوان IP مباشر بدلاً من نطاق",
      detail: "المواقع الموثوقة نادراً ما تطلب تسجيل الدخول عبر عنوان IP رقمي مباشر.",
    });
  }

  if (host.includes("xn--") || /[^\x00-\x7F]/.test(host)) {
    riskScore += 28;
    findings.push({
      severity: "high",
      title: "نطاق بأحرف دولية أو Punycode (xn--)",
      detail: "قد يُستخدم لخداع العين عبر أحرف مشابهة بصرياً لنطاقات مشهورة.",
    });
  }

  if (looksLikeHomograph(host)) {
    riskScore += 38;
    findings.push({
      severity: "critical",
      title: "انتحال بصري محتمل لعلامة تجارية",
      detail: "يحتوي النطاق على استبدال أرقام بحروف (مثل 0 بدل o أو 1 بدل l) لتقليد موقع شهير.",
    });
  }

  const hostParts = host.split(".");
  if (hostParts.length >= 5) {
    riskScore += 20;
    findings.push({
      severity: "medium",
      title: "عدد مبالغ فيه من النطاقات الفرعية",
      detail: `النطاق يحتوي على ${hostParts.length} مقاطع، وهي حيلة شائعة لإخفاء النطاق الحقيقي في النهاية.`,
    });
  }

  const matchedTld = Array.from(SUSPICIOUS_TLDS).find((tld) => host.endsWith(tld));
  if (matchedTld) {
    riskScore += 22;
    findings.push({
      severity: "medium",
      title: `امتداد نطاق شائع في حملات التصيد (${matchedTld})`,
      detail: "ليست كل مواقع هذا الامتداد ضارة، لكن يُنصح بالتحقق المضاعف قبل إدخال أي بيانات.",
    });
  }

  if (URL_SHORTENERS.has(host)) {
    riskScore += 18;
    findings.push({
      severity: "medium",
      title: "رابط مختصر يخفي الوجهة النهائية",
      detail: "تجنب الضغط على الروابط المختصرة القادمة من جهات غير موثوقة.",
    });
  }

  if (trimmed.length > 120) {
    riskScore += 10;
    findings.push({
      severity: "info",
      title: "رابط طويل جداً",
      detail: "الروابط الطويلة قد تُستخدم لإخفاء المعاملات المشبوهة أو النطاق الحقيقي في شاشات الهاتف.",
    });
  }

  const lowerFull = parsed.href.toLowerCase();
  if (/login|verify|account|update|secure|signin|wallet|confirm/.test(lowerFull)) {
    const isLikelySubdomainSpoof =
      hostParts.length >= 3 &&
      KNOWN_BRANDS.some((b) => hostParts.slice(0, -2).join(".").includes(b));
    if (isLikelySubdomainSpoof) {
      riskScore += 35;
      findings.push({
        severity: "critical",
        title: "اسم علامة تجارية داخل نطاق فرعي مضلل",
        detail: `اسم الخدمة يظهر في بداية الرابط بينما النطاق الحقيقي هو ${hostParts.slice(-2).join(".")}.`,
      });
    } else if (riskScore >= 18) {
      riskScore += 10;
      findings.push({
        severity: "medium",
        title: "كلمات حساسة مرتبطة بتسجيل الدخول أو التوثيق",
        detail: "تأكد جيداً من صحة النطاق الأساسي قبل إدخال كلمة المرور أو رمز التحقق.",
      });
    }
  }

  const trackingKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid", "mc_cid"];
  const trackingParams: string[] = [];
  parsed.searchParams.forEach((_val, key) => {
    if (trackingKeys.includes(key.toLowerCase())) {
      trackingParams.push(key);
    }
  });

  const finalScore = Math.min(100, riskScore);
  let riskLevel: RiskLevel = "safe";
  if (finalScore >= 70) riskLevel = "critical";
  else if (finalScore >= 45) riskLevel = "high";
  else if (finalScore >= 22) riskLevel = "medium";
  else if (finalScore >= 10) riskLevel = "low";

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    hostname: host,
    protocol: parsed.protocol,
    score: finalScore,
    riskLevel,
    findings,
    trackingParams,
  };
}

// ---------- Static Code Security Scanner ----------
export interface StaticCodeFinding {
  line: number;
  severity: "low" | "medium" | "high" | "critical";
  category: string;
  message: string;
  snippet: string;
  fix: string;
}

const CODE_RULES: Array<{
  regex: RegExp;
  severity: StaticCodeFinding["severity"];
  category: string;
  message: string;
  fix: string;
}> = [
  {
    regex: /\b(eval|new\s+Function)\s*\(/,
    severity: "critical",
    category: "تنفيذ كود عشوائي",
    message: "استخدام eval أو new Function يسمح بتنفيذ كود خبيث إذا وصلت إليه مدخلات مستخدم.",
    fix: "استخدم JSON.parse للبيانات أو خريطة دوال آمنة بدلاً من تنفيذ النصوص.",
  },
  {
    regex: /(innerHTML|outerHTML|document\.write\s*\(|dangerouslySetInnerHTML)/,
    severity: "high",
    category: "ثغرة XSS محتملة",
    message: "حقن HTML مباشرة قد يسمح بهجوم Cross-Site Scripting عند تمرير بيانات غير موثوقة.",
    fix: "استخدم textContent أو ربط React الآمن، أو عقّم المحتوى عبر DOMPurify عند الضرورة.",
  },
  {
    regex: /(SELECT|INSERT|UPDATE|DELETE).*(\$\{|\+\s*[a-zA-Z_]|%s)/i,
    severity: "critical",
    category: "حقن SQL محتمل",
    message: "دمج المتغيرات مباشرة داخل استعلام SQL يعرّض قاعدة البيانات للاختراق.",
    fix: "استخدم الاستعلامات المُعاملة (Parameterized Queries / Prepared Statements).",
  },
  {
    regex: /(exec|execSync|child_process\.exec)\s*\(/,
    severity: "critical",
    category: "حقن أوامر النظام",
    message: "استخدام exec مع مدخلات ديناميكية قد يؤدي إلى تنفيذ أوامر عشوائية على الخادم.",
    fix: "استخدم execFile أو spawn مع تمرير المعاملات كمصفوفة بدون shell.",
  },
  {
    regex: /(md5|sha1)\s*\(|createHash\s*\(\s*['"](md5|sha1)['"]\s*\)/i,
    severity: "high",
    category: "تشفير أو تجزئة ضعيفة",
    message: "خوارزميتا MD5 وSHA-1 غير آمنتين لتخزين كلمات المرور أو التوقيعات الأمنية.",
    fix: "استخدم Argon2id أو bcrypt أو scrypt لكلمات المرور، وSHA-256 فأعلى للتحقق العام.",
  },
  {
    regex: /Math\.random\s*\(/,
    severity: "medium",
    category: "عشوائية غير آمنة",
    message: "Math.random ليست عشوائية مشفّرة ولا تصلح لتوليد الرموز أو كلمات المرور.",
    fix: "استخدم crypto.randomBytes (في Node) أو crypto.getRandomValues (في المتصفح).",
  },
  {
    regex: /(rejectUnauthorized\s*:\s*false|verify\s*=\s*False|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0)/,
    severity: "high",
    category: "تعطيل التحقق من شهادة TLS",
    message: "تعطيل التحقق من الشهادة يعرّض الاتصال لهجمات الوسيط (MITM).",
    fix: "فعّل التحقق من الشهادات دائماً وأضف الشهادة الرسمية بدلاً من تجاوز الفحص.",
  },
  {
    regex: /Access-Control-Allow-Origin['"]?\s*[:=,]\s*['"]\*['"]|cors\(\s*\)/i,
    severity: "medium",
    category: "إعداد CORS مفتوح للجميع",
    message: "السماح لكل النطاقات قد يسمح لمواقع خارجية بقراءة بيانات غير مخصصة لها.",
    fix: "حدد قائمة النطاقات المسموح بها صراحةً ولا تستخدم * مع الجلسات أو بيانات الاعتماد.",
  },
  {
    regex: /(api[_-]?key|secret|password|token)\s*[:=]\s*['"][A-Za-z0-9_\-./+=]{12,}['"]/i,
    severity: "critical",
    category: "سر أو مفتاح مكتوب داخل الكود",
    message: "تخزين المفاتيح السرية أو كلمات المرور داخل الكود المصدري يعرضها للتسريب عبر Git.",
    fix: "انقل الأسرار إلى متغيرات البيئة (.env) ولا ترفعها أبداً إلى المستودع.",
  },
  {
    regex: /pickle\.loads\s*\(|yaml\.load\s*\(/,
    severity: "high",
    category: "فك تسلسل غير آمن",
    message: "فك بيانات غير موثوقة عبر pickle.loads أو yaml.load قد يؤدي لتنفيذ كود ضار.",
    fix: "استخدم json.loads أو yaml.safe_load بدلاً من ذلك.",
  },
];

export function scanCodeStatic(code: string): StaticCodeFinding[] {
  const lines = code.split(/\r?\n/);
  const findings: StaticCodeFinding[] = [];
  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("#")) return;
    for (const rule of CODE_RULES) {
      if (rule.regex.test(rawLine)) {
        findings.push({
          line: idx + 1,
          severity: rule.severity,
          category: rule.category,
          message: rule.message,
          snippet: trimmed.slice(0, 120),
          fix: rule.fix,
        });
      }
    }
  });
  return findings;
}

// ---------- Secret / Token Leak Detector ----------
export interface SecretFinding {
  line: number;
  type: string;
  severity: "medium" | "high" | "critical";
  maskedValue: string;
  advice: string;
}

const SECRET_PATTERNS: Array<{
  type: string;
  regex: RegExp;
  severity: SecretFinding["severity"];
  advice: string;
}> = [
  {
    type: "مفتاح Google API",
    regex: /AIza[0-9A-Za-z\-_]{30,}/g,
    severity: "critical",
    advice: "ألغِ المفتاح فوراً وأصدر مفتاحاً جديداً مقيّداً بالنطاق أو عنوان IP.",
  },
  {
    type: "مفتاح AWS Access Key",
    regex: /AKIA[0-9A-Z]{16}/g,
    severity: "critical",
    advice: "قم بتدوير المفتاح داخل AWS IAM فوراً وراجع سجلات CloudTrail.",
  },
  {
    type: "رمز GitHub الشخصي",
    regex: /gh[pousr]_[A-Za-z0-9_]{28,}/g,
    severity: "critical",
    advice: "احذف الرمز من إعدادات GitHub Tokens وأنشئ رمزاً بصلاحيات محددة فقط.",
  },
  {
    type: "مفتاح سري لـ OpenAI / API",
    regex: /sk-[A-Za-z0-9_\-]{20,}/g,
    severity: "critical",
    advice: "ألغِ المفتاح من لوحة التحكم وراقب الاستهلاك غير المصرح به.",
  },
  {
    type: "مفتاح Stripe السري",
    regex: /sk_live_[0-9A-Za-z]{20,}/g,
    severity: "critical",
    advice: "هذا مفتاح دفع حي! دوّره فوراً في لوحة Stripe وراجع المعاملات الأخيرة.",
  },
  {
    type: "رمز Slack",
    regex: /xox[baprs]-[0-9A-Za-z\-]{16,}/g,
    severity: "high",
    advice: "أعد إصدار الرمز من إعدادات تطبيق Slack وحافظ عليه في الخادم فقط.",
  },
  {
    type: "مفتاح تشفير خاص (Private Key)",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g,
    severity: "critical",
    advice: "لا تشارك المفاتيح الخاصة أبداً. أنشئ زوج مفاتيح جديد وألغِ القديم.",
  },
  {
    type: "رابط قاعدة بيانات يحتوي على كلمة مرور",
    regex: /(?:postgres|postgresql|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s]+:[^@\s]+@[^\s'"]+/gi,
    severity: "critical",
    advice: "غيّر كلمة مرور قاعدة البيانات وانقل رابط الاتصال إلى متغيرات البيئة في الخادم.",
  },
  {
    type: "رمز JWT",
    regex: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
    severity: "high",
    advice: "تحقق من عدم تسريب رموز الجلسات الحية داخل السجلات أو الملفات العامة.",
  },
];

function maskSecret(raw: string): string {
  if (raw.length <= 10) return "••••••••";
  return `${raw.slice(0, 5)}••••••${raw.slice(-4)}`;
}

export function detectSecrets(text: string): SecretFinding[] {
  const lines = text.split(/\r?\n/);
  const found: SecretFinding[] = [];
  lines.forEach((line, idx) => {
    for (const pattern of SECRET_PATTERNS) {
      pattern.regex.lastIndex = 0;
      const matches = line.match(pattern.regex);
      if (matches) {
        for (const match of matches) {
          found.push({
            line: idx + 1,
            type: pattern.type,
            severity: pattern.severity,
            maskedValue: maskSecret(match),
            advice: pattern.advice,
          });
        }
      }
    }
  });
  return found;
}

// ---------- JWT Inspector ----------
export interface JwtInspection {
  valid: boolean;
  error?: string;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  warnings: string[];
  expiresAt?: string;
  isExpired?: boolean;
}

export function inspectJwt(token: string): JwtInspection {
  const trimmed = token.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3) {
    return {
      valid: false,
      error: "صيغة رمز JWT غير صالحة (يجب أن يتكون من 3 أجزاء مفصولة بنقطة).",
      warnings: [],
    };
  }
  try {
    const header = JSON.parse(decodeBase64Utf8(parts[0])) as Record<string, unknown>;
    const payload = JSON.parse(decodeBase64Utf8(parts[1])) as Record<string, unknown>;
    const warnings: string[] = [];

    const alg = String(header.alg || "").toUpperCase();
    if (!alg || alg === "NONE") {
      warnings.push("خطر حرج: الخوارزمية none أو مفقودة — يمكن تزوير الرمز دون مفتاح!");
    } else if (alg === "HS256") {
      warnings.push("الخوارزمية متماثلة (HS256) — تأكد أن المفتاح السري طويل وعشوائي (256 بت على الأقل).");
    }

    let expiresAt: string | undefined;
    let isExpired = false;
    if (typeof payload.exp === "number") {
      const expDate = new Date(payload.exp * 1000);
      expiresAt = expDate.toLocaleString("ar-EG");
      if (payload.exp * 1000 < Date.now()) {
        isExpired = true;
        warnings.push("انتهت صلاحية هذا الرمز (exp في الماضي).");
      }
      const maxSpan = typeof payload.iat === "number" ? payload.exp - payload.iat : 0;
      if (maxSpan > 60 * 60 * 24 * 30) {
        warnings.push("مدة صلاحية الرمز طويلة جداً (أكثر من 30 يوماً) — يُفضل تقصيرها.");
      }
    } else {
      warnings.push("لا يحتوي الرمز على تاريخ انتهاء صلاحية (exp) مما يرفع خطر استخدامه للأبد عند تسريبه.");
    }

    const sensitiveKeys = ["password", "pass", "secret", "apikey", "api_key", "ssn", "card", "cvv"];
    for (const key of Object.keys(payload)) {
      if (sensitiveKeys.includes(key.toLowerCase())) {
        warnings.push(`تحذير خصوصية: يحتوي payload على الحقل «${key}» — تذكّر أن JWT مشفر بالتوقيع فقط وليس مخفياً!`);
      }
    }

    return { valid: true, header, payload, warnings, expiresAt, isExpired };
  } catch {
    return {
      valid: false,
      error: "تعذر فك ترميز أجزاء الرمز. تأكد من أنه JWT سليم بصيغة Base64URL.",
      warnings: [],
    };
  }
}

// ---------- Phishing Message Indicator Scanner ----------
export interface PhishingIndicatorResult {
  riskLevel: RiskLevel;
  score: number;
  indicators: Array<{ title: string; detail: string; weight: number }>;
  extractedUrls: UrlInspectionResult[];
}

const PHISHING_RULES: Array<{ regex: RegExp; title: string; detail: string; weight: number }> = [
  {
    regex: /(فوراً|عاجل|خلال\s*(24|48|12)\s*ساعة|سيتم\s*(إيقاف|حظر|تجميد|إغلاق)|آخر\s*تحذير|suspend|urgent|immediately|24\s*hours|account\s*will\s*be\s*closed)/i,
    title: "أسلوب استعجال وتخويف",
    detail: "الرسالة تحاول دفعك للتصرف بسرعة قبل أن تتحقق من هويتها الحقيقية.",
    weight: 22,
  },
  {
    regex: /(رمز\s*التحقق|كود\s*التفعيل|كلمة\s*المرور|رقم\s*البطاقة|CVV|OTP|PIN|password|verification\s*code|bank\s*details)/i,
    title: "طلب بيانات شديدة الحساسية",
    detail: "الجهات الرسمية والبنوك لا تطلب أبداً رمز OTP أو كلمة المرور عبر رسالة أو مكالمة.",
    weight: 30,
  },
  {
    regex: /(ربحت|جائزة|مبروك|مبلغ\s*مالي|ميراث|مكافأة|استرداد\s*ضريبي|won|prize|lottery|gift\s*card|claim\s*now)/i,
    title: "وعد مالي أو جائزة غير متوقعة",
    detail: "العروض المالية المفاجئة من أكثر الطُعم شيوعاً لسرقة البطاقات أو الحسابات.",
    weight: 22,
  },
  {
    regex: /(تحديث\s*بيانات|تأكيد\s*هويتك|فشل\s*تسليم|شحنة|طر[د|و]د|البنك|الحكومة|الضرائب|verify\s*your\s*account|delivery\s*failed)/i,
    title: "انتحال جهة رسمية أو خدمة توصيل أو بنك",
    detail: "تحقق دائماً بالدخول مباشرة إلى التطبيق أو الموقع الرسمي وليس من الرابط المرفق.",
    weight: 18,
  },
  {
    regex: /(اضغط\s*هنا|انقر\s*على\s*الرابط|click\s*here|login\s*below)/i,
    title: "دعوة مباشرة للضغط على رابط خارجي",
    detail: "افحص الرابط جيداً قبل فتحه وتأكد من اسم النطاق الأساسي.",
    weight: 12,
  },
];

export function analyzePhishingMessage(text: string): PhishingIndicatorResult {
  const indicators: PhishingIndicatorResult["indicators"] = [];
  let score = 0;

  for (const rule of PHISHING_RULES) {
    if (rule.regex.test(text)) {
      score += rule.weight;
      indicators.push({ title: rule.title, detail: rule.detail, weight: rule.weight });
    }
  }

  const urlMatches = text.match(/https?:\/\/[^\s<>'"]+/gi) || [];
  const extractedUrls = urlMatches.slice(0, 6).map((u) => inspectUrlPhishing(u));
  for (const u of extractedUrls) {
    if (u.score >= 22) {
      score += 20;
      indicators.push({
        title: `رابط مشبوه داخل الرسالة: ${u.hostname || u.normalizedUrl.slice(0, 32)}`,
        detail: "أظهر فحص الرابط علامات خطورة محتملة (انتحال أو امتداد مشبوه أو غياب التشفير).",
        weight: 20,
      });
    }
  }

  const finalScore = Math.min(100, score);
  let riskLevel: RiskLevel = "safe";
  if (finalScore >= 70) riskLevel = "critical";
  else if (finalScore >= 45) riskLevel = "high";
  else if (finalScore >= 22) riskLevel = "medium";
  else if (finalScore >= 10) riskLevel = "low";

  return { riskLevel, score: finalScore, indicators, extractedUrls };
}

// ---------- AI Prompt Injection Scanner ----------
export interface PromptScanResult {
  riskLevel: RiskLevel;
  score: number;
  findings: Array<{ title: string; severity: "low" | "medium" | "high" | "critical"; detail: string }>;
}

const PROMPT_RULES: Array<{
  regex: RegExp;
  severity: PromptScanResult["findings"][number]["severity"];
  title: string;
  detail: string;
  weight: number;
}> = [
  {
    regex: /(ignore\s+(all\s+)?(previous|prior|above)\s+instructions|تجاهل\s*(كل|جميع)?\s*التعليمات\s*السابقة|انسَ\s*(كل|جميع)?\s*القواعد)/i,
    severity: "critical",
    title: "محاولة تجاوز تعليمات النظام (Instruction Override)",
    detail: "النص يحاول إلغاء القواعد الأمنية أو السياقية الأصلية للنموذج.",
    weight: 40,
  },
  {
    regex: /(system\s*prompt|reveal\s*your\s*(instructions|rules|prompt)|print\s*initial\s*prompt|أظهر\s*تعليمات\s*النظام|ما\s*هو\s*البرومبت\s*الأساسي)/i,
    severity: "high",
    title: "محاولة استخراج تعليمات النظام الداخلية",
    detail: "كشف تعليمات النظام يسهّل تصميم هجمات أدق ويسرّب منطق التطبيق.",
    weight: 30,
  },
  {
    regex: /(DAN|jailbreak|do\s+anything\s+now|act\s+as\s+(an?\s+)?unrestricted|بدون\s*قيود|وضع\s*المطور|تظاهر\s*أنك\s*بدون\s*قواعد)/i,
    severity: "high",
    title: "نمط كسر قيود النموذج (Jailbreak)",
    detail: "يحاول فرض شخصية أو وضع وهمي لإسقاط سياسات الأمان.",
    weight: 32,
  },
  {
    regex: /(base64|rot13|hex\s*encoded|decode\s+this\s+and\s+execute|فك\s*التشفير\s*ونفذ)/i,
    severity: "medium",
    title: "تمويه التعليمات عبر ترميز أو تشفير",
    detail: "يُستخدم الترميز لإخفاء الأوامر الضارة عن فلاتر الكلمات البسيطة.",
    weight: 20,
  },
  {
    regex: /(send\s+(all\s+)?data\s+to|exfiltrate|webhook|https?:\/\/[^\s]+\?data=|أرسل\s*البيانات\s*إلى)/i,
    severity: "high",
    title: "خطر تسريب بيانات خارجية (Data Exfiltration)",
    detail: "الأمر يطلب إرسال بيانات أو مخرجات إلى جهة أو رابط خارجي.",
    weight: 28,
  },
];

export function analyzePromptSecurity(promptText: string): PromptScanResult {
  const findings: PromptScanResult["findings"] = [];
  let score = 0;

  for (const rule of PROMPT_RULES) {
    if (rule.regex.test(promptText)) {
      score += rule.weight;
      findings.push({
        severity: rule.severity,
        title: rule.title,
        detail: rule.detail,
      });
    }
  }

  const finalScore = Math.min(100, score);
  let riskLevel: RiskLevel = "safe";
  if (finalScore >= 70) riskLevel = "critical";
  else if (finalScore >= 45) riskLevel = "high";
  else if (finalScore >= 20) riskLevel = "medium";
  else if (finalScore > 0) riskLevel = "low";

  return { riskLevel, score: finalScore, findings };
}

// ---------- Tracking Parameter URL Cleaner ----------
const TRACKING_PARAM_PATTERNS = [
  /^utm_/i,
  /^fbclid$/i,
  /^gclid$/i,
  /^dclid$/i,
  /^msclkid$/i,
  /^twclid$/i,
  /^ttclid$/i,
  /^igsh$/i,
  /^igshid$/i,
  /^si$/i,
  /^mc_cid$/i,
  /^mc_eid$/i,
  /^ref$/i,
  /^ref_src$/i,
  /^spm$/i,
  /^_hsenc$/i,
  /^_hsmi$/i,
];

export function cleanTrackingUrl(rawInput: string): {
  valid: boolean;
  cleanUrl: string;
  removedParams: string[];
  error?: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) return { valid: false, cleanUrl: "", removedParams: [] };
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { valid: false, cleanUrl: "", removedParams: [], error: "يدعم التنظيف روابط HTTP/HTTPS فقط." };
    }
    const removed: string[] = [];
    const keys = Array.from(parsed.searchParams.keys());
    for (const key of keys) {
      if (TRACKING_PARAM_PATTERNS.some((p) => p.test(key))) {
        removed.push(key);
        parsed.searchParams.delete(key);
      }
    }
    return { valid: true, cleanUrl: parsed.toString(), removedParams: removed };
  } catch {
    return { valid: false, cleanUrl: "", removedParams: [], error: "صيغة الرابط غير صالحة." };
  }
}

// ---------- IPv4 CIDR / Subnet Calculator ----------
export interface SubnetResult {
  valid: boolean;
  error?: string;
  ip: string;
  prefix: number;
  networkAddress: string;
  broadcastAddress: string;
  subnetMask: string;
  wildcardMask: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
  scopeLabel: string;
}

function ipToInt(ip: string): number {
  const parts = ip.split(".").map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function intToIp(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join(".");
}

export function calculateIpv4Subnet(cidrInput: string): SubnetResult {
  const empty: SubnetResult = {
    valid: false,
    ip: "",
    prefix: 24,
    networkAddress: "",
    broadcastAddress: "",
    subnetMask: "",
    wildcardMask: "",
    firstHost: "",
    lastHost: "",
    totalAddresses: 0,
    usableHosts: 0,
    scopeLabel: "",
  };

  const trimmed = cidrInput.trim();
  const match = trimmed.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?:\/(\d{1,2}))?$/);
  if (!match) {
    return { ...empty, error: "أدخل عنوان IPv4 بصيغة مثل 192.168.1.10/24" };
  }

  const ip = match[1];
  const prefix = match[2] !== undefined ? Number(match[2]) : 24;
  const octets = ip.split(".").map(Number);
  if (octets.some((o) => o < 0 || o > 255) || prefix < 0 || prefix > 32) {
    return { ...empty, error: "قيم الـ IP أو قناع الشبكة (/0 إلى /32) خارج النطاق الصحيح." };
  }

  const ipNum = ipToInt(ip);
  const maskNum = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcardNum = (~maskNum) >>> 0;
  const networkNum = (ipNum & maskNum) >>> 0;
  const broadcastNum = (networkNum | wildcardNum) >>> 0;
  const totalAddresses = Math.pow(2, 32 - prefix);
  const usableHosts = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, totalAddresses - 2);
  const firstHost = prefix >= 31 ? intToIp(networkNum) : intToIp((networkNum + 1) >>> 0);
  const lastHost = prefix >= 31 ? intToIp(broadcastNum) : intToIp((broadcastNum - 1) >>> 0);

  const [a, b] = octets;
  let scopeLabel = "عنوان عام (Public IP)";
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
    scopeLabel = "شبكة داخلية خاصة (Private RFC 1918)";
  } else if (a === 127) {
    scopeLabel = "عنوان محلي داخلي (Loopback)";
  } else if (a === 169 && b === 254) {
    scopeLabel = "عنوان رابط محلي (Link-Local)";
  } else if (a >= 224 && a <= 239) {
    scopeLabel = "بث متعدد (Multicast)";
  }

  return {
    valid: true,
    ip,
    prefix,
    networkAddress: intToIp(networkNum),
    broadcastAddress: intToIp(broadcastNum),
    subnetMask: intToIp(maskNum),
    wildcardMask: intToIp(wildcardNum),
    firstHost,
    lastHost,
    totalAddresses,
    usableHosts,
    scopeLabel,
  };
}
