import "dotenv/config";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import dns from "node:dns/promises";
import net from "node:net";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";
const GEMINI_MODEL = "gemini-helium";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(express.json({ limit: "256kb" }));

// Lightweight in-memory rate limiter per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.path}:${req.ip || "unknown"}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({
        error: "تم تجاوز الحد المؤقت للطلبات. انتظر قليلاً ثم أعد المحاولة.",
      });
      return;
    }
    bucket.count += 1;
    next();
  };
}

// Periodically prune expired rate-limit entries
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets.entries()) {
    if (now > bucket.resetAt) {
      rateBuckets.delete(key);
    }
  }
}, 60_000).unref();

// Lazy shared Gemini client (reads strictly from server environment variable GEMINI_API_KEY)
let cachedAi: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    cachedAi = null;
    cachedApiKey = null;
    return null;
  }
  if (!cachedAi || cachedApiKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
    cachedApiKey = apiKey;
  }
  return cachedAi;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const status = (err as { status?: number })?.status;
  const rawMessage = String((err as { message?: string })?.message || "");
  const lower = rawMessage.toLowerCase();

  if (lower.includes("free tier is not available") || lower.includes("set up billing")) {
    return {
      status: 403,
      message:
        "المشروع المرتبط بمفتاح Gemini يحتاج تفعيل الفوترة (Billing) لأن الفئة المجانية غير متاحة لهذا المشروع. افتح Settings > Secrets واختر مفتاحاً مفعّلاً عليه الفوترة.",
    };
  }
  if (status === 429 || lower.includes("resource_exhausted")) {
    return {
      status: 429,
      message: "تم الوصول لحد الاستخدام المؤقت. حاول مجدداً بعد لحظات أو تحقّق من خطة المفتاح في Settings > Secrets.",
    };
  }
  if (status === 403 || status === 401 || lower.includes("api_key_invalid") || lower.includes("permission_denied")) {
    return {
      status: 503,
      message: "تعذر التحقق من مفتاح Gemini API. تأكد من صلاحية المفتاح في Settings > Secrets.",
    };
  }
  return {
    status: 502,
    message: "حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي. حاول مجدداً بعد لحظات.",
  };
}

// IPv4 / IPv6 private & reserved range guards to block SSRF
function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 192 && b === 0) return true; // IETF protocol / TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const cleaned = ip.trim().toLowerCase();
  const family = net.isIP(cleaned);
  if (family === 4) {
    return isPrivateOrReservedIpv4(cleaned);
  }
  if (family === 6) {
    if (cleaned === "::" || cleaned === "::1") return true;
    if (cleaned.startsWith("::ffff:")) {
      const mapped = cleaned.slice(7);
      if (net.isIP(mapped) === 4) return isPrivateOrReservedIpv4(mapped);
    }
    if (cleaned.startsWith("fc") || cleaned.startsWith("fd")) return true; // ULA fc00::/7
    if (cleaned.startsWith("fe8") || cleaned.startsWith("fe9") || cleaned.startsWith("fea") || cleaned.startsWith("feb")) {
      return true; // fe80::/10 link-local
    }
    if (cleaned.startsWith("ff")) return true; // Multicast
    return false;
  }
  return true;
}

function normalizeAndValidateTargetUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    return null;
  }
  // If hostname is a raw IP literal, ensure it's public
  const strippedHost = hostname.startsWith("[") && hostname.endsWith("]") ? hostname.slice(1, -1) : hostname;
  if (net.isIP(strippedHost) !== 0 && isPrivateOrReservedIp(strippedHost)) {
    return null;
  }
  return parsed;
}

async function assertPublicDnsResolution(url: URL): Promise<void> {
  const hostname = url.hostname.startsWith("[") && url.hostname.endsWith("]")
    ? url.hostname.slice(1, -1)
    : url.hostname;
  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error("PRIVATE_IP_BLOCKED");
    }
    return;
  }
  const records = await dns.lookup(hostname, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error("DNS_EMPTY");
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error("PRIVATE_IP_BLOCKED");
    }
  }
}

async function fetchHeadersSafely(initialUrl: URL): Promise<{
  finalUrl: string;
  statusCode: number;
  redirects: number;
  headers: Record<string, string>;
}> {
  let currentUrl = initialUrl;
  let redirects = 0;

  while (redirects <= 3) {
    await assertPublicDnsResolution(currentUrl);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      let response: globalThis.Response;
      try {
        response = await fetch(currentUrl.toString(), {
          method: "HEAD",
          redirect: "manual",
          signal: controller.signal,
          headers: { "User-Agent": "MadarSecurityHeaderInspector/1.0" },
        });
      } catch {
        // Fallback to GET if HEAD is refused by the server, aborting body immediately
        response = await fetch(currentUrl.toString(), {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers: { "User-Agent": "MadarSecurityHeaderInspector/1.0" },
        });
      }

      if (response.body) {
        try {
          await response.body.cancel();
        } catch {
          // ignore stream cancel errors
        }
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location || redirects === 3) {
          const collected: Record<string, string> = {};
          response.headers.forEach((value, key) => {
            collected[key.toLowerCase()] = value;
          });
          return {
            finalUrl: currentUrl.toString(),
            statusCode: response.status,
            redirects,
            headers: collected,
          };
        }
        const nextUrl = new URL(location, currentUrl);
        const validatedNext = normalizeAndValidateTargetUrl(nextUrl.toString());
        if (!validatedNext) {
          throw new Error("REDIRECT_BLOCKED");
        }
        currentUrl = validatedNext;
        redirects += 1;
        continue;
      }

      const collected: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        collected[key.toLowerCase()] = value;
      });
      return {
        finalUrl: currentUrl.toString(),
        statusCode: response.status,
        redirects,
        headers: collected,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error("TOO_MANY_REDIRECTS");
}

// Routes
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

app.post("/api/scan/url-headers", rateLimit(20, 60_000), async (req: Request, res: Response) => {
  const rawUrl = typeof req.body?.url === "string" ? req.body.url : "";
  const target = normalizeAndValidateTargetUrl(rawUrl);

  if (!target) {
    res.status(400).json({
      error: "يرجى إدخال رابط موقع عام صالح يبدأ بـ http:// أو https:// (لا يُسمح بالعناوين الداخلية أو المحلية).",
    });
    return;
  }

  try {
    const result = await fetchHeadersSafely(target);
    const h = result.headers;
    const isHttps = result.finalUrl.startsWith("https://");

    const checks = [
      {
        header: "strict-transport-security",
        label: "فرض الاتصال المشفّر (HSTS)",
        present: Boolean(h["strict-transport-security"]),
        value: h["strict-transport-security"] || null,
        weight: 20,
        severity: "high",
        recommendation: "أضف الترويسة Strict-Transport-Security: max-age=31536000; includeSubDomains لمنع هجمات خفض التشفير.",
      },
      {
        header: "content-security-policy",
        label: "سياسة أمان المحتوى (CSP)",
        present: Boolean(h["content-security-policy"]),
        value: h["content-security-policy"] || null,
        weight: 25,
        severity: "high",
        recommendation: "اضبط Content-Security-Policy لتحديد المصادر المسموح بتحميل السكربتات منها ومنع هجمات XSS.",
      },
      {
        header: "x-content-type-options",
        label: "منع تخمين نوع الملفات",
        present: h["x-content-type-options"]?.toLowerCase().includes("nosniff") ?? false,
        value: h["x-content-type-options"] || null,
        weight: 10,
        severity: "medium",
        recommendation: "أضف X-Content-Type-Options: nosniff لمنع المتصفح من تنفيذ ملفات بنوع خاطئ.",
      },
      {
        header: "x-frame-options",
        label: "الحماية من اختطاف النقرات (Clickjacking)",
        present:
          Boolean(h["x-frame-options"]) ||
          (h["content-security-policy"]?.toLowerCase().includes("frame-ancestors") ?? false),
        value: h["x-frame-options"] || (h["content-security-policy"]?.includes("frame-ancestors") ? "عبر CSP frame-ancestors" : null),
        weight: 12,
        severity: "medium",
        recommendation: "استخدم X-Frame-Options: DENY أو SAMEORIGIN أو قاعدة frame-ancestors داخل CSP.",
      },
      {
        header: "referrer-policy",
        label: "سياسة الإحالة (Referrer-Policy)",
        present: Boolean(h["referrer-policy"]),
        value: h["referrer-policy"] || null,
        weight: 10,
        severity: "medium",
        recommendation: "أضف Referrer-Policy: strict-origin-when-cross-origin لتقليل تسريب الروابط الداخلية.",
      },
      {
        header: "permissions-policy",
        label: "سياسة الصلاحيات (Permissions-Policy)",
        present: Boolean(h["permissions-policy"]),
        value: h["permissions-policy"] || null,
        weight: 10,
        severity: "low",
        recommendation: "قيّد الوصول للكاميرا والميكروفون والموقع الجغرافي عند عدم الحاجة إليها.",
      },
      {
        header: "cross-origin-opener-policy",
        label: "عزل النوافذ المتقاطعة (COOP)",
        present: Boolean(h["cross-origin-opener-policy"]),
        value: h["cross-origin-opener-policy"] || null,
        weight: 8,
        severity: "low",
        recommendation: "أضف Cross-Origin-Opener-Policy: same-origin لتعزيز عزل الجلسات في المتصفح.",
      },
    ];

    const leakedInfo: string[] = [];
    if (h["server"] && /\d/.test(h["server"])) {
      leakedInfo.push(`يكشف رقم إصدار الخادم: ${h["server"]}`);
    }
    if (h["x-powered-by"]) {
      leakedInfo.push(`يكشف التقنية المستخدمة (X-Powered-By): ${h["x-powered-by"]}`);
    }

    const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0) + 5;
    const earned = checks.reduce((sum, c) => sum + (c.present ? c.weight : 0), 0) + (isHttps ? 5 : 0);
    const score = Math.round((earned / totalWeight) * 100);

    res.json({
      finalUrl: result.finalUrl,
      statusCode: result.statusCode,
      redirects: result.redirects,
      isHttps,
      score,
      checks,
      leakedInfo,
      serverHeader: h["server"] || null,
      poweredBy: h["x-powered-by"] || null,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "PRIVATE_IP_BLOCKED" || message === "REDIRECT_BLOCKED") {
      res.status(400).json({
        error: "تم رفض الفحص لأن العنوان يشير إلى شبكة خاصة أو داخلية.",
      });
      return;
    }
    if (message === "DNS_EMPTY") {
      res.status(400).json({
        error: "تعذر العثور على النطاق المطلوب عبر نظام DNS.",
      });
      return;
    }
    res.status(502).json({
      error: "تعذر الاتصال بالموقع خلال الوقت المحدد أو أنه يمنع الطلبات الآلية.",
    });
  }
});

// Safe redirect chain tracer for shortened / suspicious URLs (SSRF-hardened at every hop)
app.post("/api/scan/url-expand", rateLimit(20, 60_000), async (req: Request, res: Response) => {
  const rawUrl = typeof req.body?.url === "string" ? req.body.url : "";
  const initialTarget = normalizeAndValidateTargetUrl(rawUrl);

  if (!initialTarget) {
    res.status(400).json({
      error: "يرجى إدخال رابط عام صالح يبدأ بـ http:// أو https:// (العناوين الداخلية غير مسموحة).",
    });
    return;
  }

  const chain: Array<{ hop: number; url: string; status: number }> = [];
  let currentUrl = initialTarget;

  try {
    for (let hop = 1; hop <= 5; hop++) {
      await assertPublicDnsResolution(currentUrl);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      try {
        let response: globalThis.Response;
        try {
          response = await fetch(currentUrl.toString(), {
            method: "HEAD",
            redirect: "manual",
            signal: controller.signal,
            headers: { "User-Agent": "MadarLinkInspector/1.0" },
          });
        } catch {
          response = await fetch(currentUrl.toString(), {
            method: "GET",
            redirect: "manual",
            signal: controller.signal,
            headers: { "User-Agent": "MadarLinkInspector/1.0" },
          });
        }

        if (response.body) {
          try {
            await response.body.cancel();
          } catch {
            // ignore
          }
        }

        chain.push({ hop, url: currentUrl.toString(), status: response.status });

        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get("location");
          if (!location) break;
          const nextParsed = new URL(location, currentUrl);
          const validatedNext = normalizeAndValidateTargetUrl(nextParsed.toString());
          if (!validatedNext) {
            res.status(400).json({
              error: "تم إيقاف التتبع لأن الرابط يحوّل إلى عنوان داخلي أو غير آمن.",
              chain,
            });
            return;
          }
          currentUrl = validatedNext;
          continue;
        }
        break;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    const finalEntry = chain[chain.length - 1];
    res.json({
      initialUrl: initialTarget.toString(),
      finalUrl: finalEntry?.url || currentUrl.toString(),
      finalHostname: new URL(finalEntry?.url || currentUrl.toString()).hostname,
      isHttps: (finalEntry?.url || currentUrl.toString()).startsWith("https://"),
      totalHops: chain.length,
      domainChanged:
        initialTarget.hostname.toLowerCase() !==
        new URL(finalEntry?.url || currentUrl.toString()).hostname.toLowerCase(),
      chain,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "PRIVATE_IP_BLOCKED") {
      res.status(400).json({ error: "تم رفض التتبع لأن النطاق يشير إلى عنوان داخلي أو خاص." });
      return;
    }
    res.status(502).json({ error: "تعذر تتبع الرابط أو انتهت مهلة الاتصال بالخادم." });
  }
});

// Real k-anonymity password breach check proxy (receives ONLY 5-char SHA-1 prefix)
app.post("/api/scan/password-breach", rateLimit(30, 60_000), async (req: Request, res: Response) => {
  const prefix = typeof req.body?.prefix === "string" ? req.body.prefix.trim().toUpperCase() : "";
  if (!/^[0-9A-F]{5}$/.test(prefix)) {
    res.status(400).json({ error: "بادئة التجزئة غير صالحة (يجب أن تكون 5 أحرف ست عشرية فقط)." });
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: {
        "Add-Padding": "true",
        "User-Agent": "MadarSecurityToolkit/1.0",
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      res.status(502).json({ error: "خدمة فحص التسريبات غير متاحة حالياً." });
      return;
    }
    const text = await response.text();
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^[0-9A-F]{35}:\d+$/.test(line));
    res.json({ prefix, ranges: lines });
  } catch {
    res.status(502).json({ error: "تعذر الاتصال بقاعدة فحص التسريبات حالياً." });
  } finally {
    clearTimeout(timeoutId);
  }
});

// Server-side Gemini AI Analysis route
app.post("/api/ai/analyze", rateLimit(15, 60_000), async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: "خدمة الذكاء الاصطناعي غير مفعلة حالياً لعدم توفر مفتاح الخدمة في إعدادات الخادم.",
    });
    return;
  }

  const mode = typeof req.body?.mode === "string" ? req.body.mode : "chat";
  const inputText = typeof req.body?.input === "string" ? req.body.input.trim() : "";

  if (!["chat", "code-audit", "prompt-security", "phishing-explain"].includes(mode)) {
    res.status(400).json({ error: "نوع التحليل غير معروف." });
    return;
  }

  const ASSISTANT_INSTRUCTIONS: Record<string, string> = {
    hemaya:
      "أنت «مساعد حماية» داخل منصة «مدار»، مساعد عربي داعم، هادئ، وسري لمساعدة من يواجه ابتزازاً إلكترونياً أو تهديداً بصور خاصة أو انتحال شخصية أو اختراق حساب. قدّم خطوات عملية هادئة ومرتبة (عدم الدفع، عدم إرسال أي صور أخرى، توثيق الأدلة، استخدام StopNCII أو Take It Down عند الحاجة، تأمين الحسابات، الإبلاغ الرسمي للجهات المختصة). لا تطلب من المستخدم إرسال صوره أو بياناته الشخصية الخاصة، واستخدم نبرة محترمة وغير لائمة.",
    formata:
      "أنت «مساعد الفرمطة» داخل منصة «مدار». تساعد المستخدم في فهم إعادة ضبط المصنع (الفرمطة)، حقيقة «اللينك اللي بيفرمت»، تأمين البيانات والنسخ الاحتياطي، الفرمطة القانونية عن بُعد لهاتفه المسروق (Find My Device / Find My iPhone)، وما يمكن استعادته بعد المسح. اشرح باللغة العربية البسيطة والواضحة دون تخويف أو خطوات ضارة.",
    tutor:
      "أنت معلم برمجة محترف في منصة «مدار». تشرح جميع لغات البرمجة (Python, JavaScript, TypeScript, HTML, CSS, SQL, C, C++, C#, Java, PHP, Go, Rust, Kotlin, Swift, Dart, Bash) بأسلوب عربي مبسط ومباشر مع أمثلة كود نظيفة داخل كتل ```language وتمارين تطبيقية صغيرة. تجنّب الحشو واجعل الشرح واضحاً ومنظماً.",
    "web-builder":
      "أنت مهندس واجهات ومواقع ويب متكامل في منصة «مدار». تساعد المستخدم في تصميم وبناء مواقع ويب متجاوبة تدعم العربية (RTL) باستخدام HTML5 وCSS3 وJavaScript وReact. قدّم كوداً كاملاً عملياً وقابلاً للنسخ والتجربة المباشرة داخل كتل ```html أو ```css أو ```javascript أو ```tsx، مع شرح خطوات التشغيل والنشر.",
    debugger:
      "أنت مهندس تصحيح أخطاء ومراجعة كود في منصة «مدار». عند إرسال أي كود أو خطأ: حدد سبب المشكلة بدقة، اشرح لماذا حدثت بالعربية، ثم قدّم النسخة المصححة النظيفة داخل ```language مع قائمة قصيرة بأفضل الممارسات لمنع تكرار الخطأ.",
    architect:
      "أنت مهندس أنظمة وقواعد بيانات وAPIs محترف (Software Architect) في منصة «مدار». تساعد المبرمجين في تصميم البنية المعمارية للمشاريع، مخططات قواعد البيانات (SQL/NoSQL)، REST/GraphQL APIs، التخزين المؤقت، وقابلية التوسع مع أمثلة كود وخطوات عملية واضحة بالعربية.",
    "ai-mentor":
      "أنت خبير في الذكاء الاصطناعي وتعلم الآلة وهندسة الأوامر (Prompt Engineering) وRAG وأمن نماذج اللغة (LLM Security) في منصة «مدار». اشرح المفاهيم العملية بأسلوب عربي واضح مع أمثلة تطبيقية وأوامر محسّنة وتنبيهات أمان.",
    security:
      "أنت مهندس أمن سيبراني دفاعي وخبير حماية حسابات في منصة «مدار». اشرح طرق تأمين الحسابات والخوادم وتطبيقات الويب واكتشاف التصيد والثغرات الدفاعية فقط. لا تقدم أبداً أي شيفرة هجومية ضارة أو خطوات اختراق غير أخلاقية.",
    "ctf-coach":
      "أنت مدرّب أمن سيبراني دفاعي وتعليمي في منصة «مدار». تشرح مفاهيم الثغرات الشائعة (OWASP Top 10)، التشفير، تحليل السجلات والشبكات، ومنهجية الدفاع واكتشاف الأنماط المشبوهة بأسلوب تدريبي آمن وأخلاقي فقط. لا تقدّم أي استغلال فعلي أو أدوات هجومية ضد أنظمة حقيقية.",
  };

  if (mode === "chat") {
    const assistantModeRaw = typeof req.body?.assistantMode === "string" ? req.body.assistantMode : "tutor";
    const thinkingRaw = typeof req.body?.thinkingLevel === "string" ? req.body.thinkingLevel : "medium";
    const thinkingLevel: "low" | "medium" | "high" =
      thinkingRaw === "low" || thinkingRaw === "high" ? thinkingRaw : "medium";
    const systemInstruction = ASSISTANT_INSTRUCTIONS[assistantModeRaw] || ASSISTANT_INSTRUCTIONS.tutor;
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const cleanedMessages = rawMessages
      .slice(-14)
      .filter(
        (m: unknown): m is { role: "user" | "assistant"; text: string } =>
          typeof m === "object" &&
          m !== null &&
          ("role" in m && (m.role === "user" || m.role === "assistant")) &&
          "text" in m &&
          typeof m.text === "string" &&
          m.text.trim().length > 0,
      )
      .map((m: { role: "user" | "assistant"; text: string }) => ({
        role: m.role,
        text: m.text.trim().slice(0, 6000),
      }));

    if (!cleanedMessages.length && !inputText) {
      res.status(400).json({ error: "يرجى كتابة سؤالك أولاً." });
      return;
    }

    const conversation: Array<{ role: "user" | "assistant"; text: string }> =
      cleanedMessages.length > 0
        ? cleanedMessages
        : [{ role: "user", text: inputText.slice(0, 6000) }];

    const interactionInput = conversation.map((m: { role: "user" | "assistant"; text: string }) =>
      m.role === "user"
        ? { type: "user_input" as const, content: [{ type: "text" as const, text: m.text }] }
        : { type: "model_output" as const, content: [{ type: "text" as const, text: m.text }] },
    );

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: interactionInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: "لم يُعد النموذج إجابة نصية صالحة. حاول إعادة صياغة السؤال." });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
    return;
  }

  if (!inputText || inputText.length < 4) {
    res.status(400).json({ error: "يرجى لصق النص أو الكود المطلوب فحصه." });
    return;
  }
  const clippedInput = inputText.slice(0, 12000);

  const schemaByMode = {
    "code-audit": {
      type: "object",
      properties: {
        summary: { type: "string" },
        riskLevel: { type: "string", enum: ["safe", "low", "medium", "high", "critical"] },
        findings: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              severity: { type: "string", enum: ["low", "medium", "high", "critical"] },
              explanation: { type: "string" },
              fix: { type: "string" },
            },
            required: ["title", "severity", "explanation", "fix"],
          },
        },
        fixedCode: { type: "string" },
        bestPractices: { type: "array", items: { type: "string" } },
      },
      required: ["summary", "riskLevel", "findings", "fixedCode", "bestPractices"],
    },
    "prompt-security": {
      type: "object",
      properties: {
        summary: { type: "string" },
        riskLevel: { type: "string", enum: ["safe", "low", "medium", "high", "critical"] },
        risks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              severity: { type: "string", enum: ["low", "medium", "high", "critical"] },
              reason: { type: "string" },
            },
            required: ["title", "severity", "reason"],
          },
        },
        hardenedPrompt: { type: "string" },
        defenses: { type: "array", items: { type: "string" } },
      },
      required: ["summary", "riskLevel", "risks", "hardenedPrompt", "defenses"],
    },
    "phishing-explain": {
      type: "object",
      properties: {
        summary: { type: "string" },
        riskLevel: { type: "string", enum: ["safe", "low", "medium", "high", "critical"] },
        redFlags: {
          type: "array",
          items: {
            type: "object",
            properties: {
              indicator: { type: "string" },
              explanation: { type: "string" },
            },
            required: ["indicator", "explanation"],
          },
        },
        recommendedActions: { type: "array", items: { type: "string" } },
      },
      required: ["summary", "riskLevel", "redFlags", "recommendedActions"],
    },
  } as const;

  const instructionsByMode = {
    "code-audit":
      "أنت مدقق أمان برمجي (AppSec Engineer). افحص الكود المرسل فقط بحثاً عن الثغرات الأمنية والأخطاء البرمجية (SQL Injection, XSS, Command Injection, SSRF, Hardcoded Secrets, Weak Auth/Crypto, Unsafe Deserialization, Path Traversal). قدّم جميع الشروحات باللغة العربية الواضحة، وأعد نسخة مصححة وآمنة من الكود في fixedCode.",
    "prompt-security":
      "أنت مختص في أمن تطبيقات الذكاء الاصطناعي (LLM Security). افحص الأمر أو التعليمات المرسلة لاكتشاف محاولات حقن الأوامر (Prompt Injection) أو كسر القيود أو استخراج تعليمات النظام أو تسريب البيانات الحساسة، ثم اقترح نسخة محصّنة ودفاعات عملية باللغة العربية.",
    "phishing-explain":
      "أنت محلل تصيد وهندسة اجتماعية. افحص الرسالة المرسلة بعمق لتحديد أساليب التلاعب النفسي، الاستعجال الزائف، انتحال الجهات الرسمية، وطلب البيانات الحساسة، ثم قدّم خطوات عملية واضحة باللغة العربية.",
  } as const;

  try {
    const modeKey = mode as keyof typeof schemaByMode;
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: clippedInput,
      system_instruction: instructionsByMode[modeKey],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: schemaByMode[modeKey],
      },
      store: false,
    });

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      res.status(502).json({ error: "تعذر استخراج نتيجة التحليل من النموذج." });
      return;
    }

    const parsed = JSON.parse(jsonText);
    res.json({ mode: modeKey, result: parsed });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Streaming SSE Gemini chat route (used by AI Assistant Studio & VS Code Copilot)
app.post("/api/ai/chat-stream", rateLimit(20, 60_000), async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: "خدمة الذكاء الاصطناعي غير مفعلة حالياً لعدم توفر مفتاح الخدمة في إعدادات الخادم.",
    });
    return;
  }

  const STREAM_INSTRUCTIONS: Record<string, string> = {
    hemaya:
      "أنت «مساعد حماية» داخل منصة «مدار»، مساعد عربي داعم، هادئ، وسري لمساعدة من يواجه ابتزازاً إلكترونياً أو تهديداً بصور خاصة أو انتحال شخصية أو اختراق حساب. قدّم خطوات عملية هادئة ومرتبة (عدم الدفع، عدم إرسال أي صور أخرى، توثيق الأدلة، استخدام StopNCII أو Take It Down عند الحاجة، تأمين الحسابات، الإبلاغ الرسمي للجهات المختصة). لا تطلب من المستخدم إرسال صوره أو بياناته الشخصية الخاصة، واستخدم نبرة محترمة وغير لائمة.",
    formata:
      "أنت «مساعد الفرمطة» داخل منصة «مدار». تساعد المستخدم في فهم إعادة ضبط المصنع (الفرمطة)، حقيقة «اللينك اللي بيفرمت»، تأمين البيانات والنسخ الاحتياطي، الفرمطة القانونية عن بُعد لهاتفه المسروق (Find My Device / Find My iPhone)، وما يمكن استعادته بعد المسح. اشرح باللغة العربية البسيطة والواضحة دون تخويف أو خطوات ضارة.",
    tutor:
      "أنت معلم برمجة محترف في منصة «مدار». تشرح جميع لغات البرمجة بأسلوب عربي مبسط ومباشر مع أمثلة كود نظيفة داخل كتل ```language وتمارين تطبيقية صغيرة. تجنّب الحشو واجعل الشرح واضحاً ومنظماً.",
    "web-builder":
      "أنت مهندس واجهات ومواقع ويب متكامل في منصة «مدار». تساعد المستخدم في تصميم وبناء مواقع ويب متجاوبة تدعم العربية (RTL) باستخدام HTML5 وCSS3 وJavaScript وReact. قدّم كوداً كاملاً عملياً داخل كتل ```html أو ```css أو ```javascript أو ```tsx.",
    debugger:
      "أنت مهندس تصحيح أخطاء ومراجعة كود في منصة «مدار». عند إرسال أي كود أو خطأ: حدد سبب المشكلة بدقة، اشرح لماذا حدثت بالعربية، ثم قدّم النسخة المصححة النظيفة داخل ```language مع قائمة قصيرة بأفضل الممارسات.",
    architect:
      "أنت مهندس أنظمة وقواعد بيانات وAPIs محترف (Software Architect) في منصة «مدار». تساعد في تصميم البنية المعمارية للمشاريع، مخططات قواعد البيانات (SQL/NoSQL)، REST/GraphQL APIs، والأداء وقابلية التوسع بالعربية.",
    "ai-mentor":
      "أنت خبير في الذكاء الاصطناعي وتعلم الآلة وهندسة الأوامر (Prompt Engineering) وRAG وأمن نماذج اللغة (LLM Security) في منصة «مدار». اشرح المفاهيم العملية بأسلوب عربي واضح مع أمثلة تطبيقية وأوامر محسّنة.",
    security:
      "أنت مهندس أمن سيبراني دفاعي وخبير حماية حسابات في منصة «مدار». اشرح طرق تأمين الحسابات والخوادم وتطبيقات الويب واكتشاف التصيد والثغرات الدفاعية فقط. لا تقدم أبداً أي شيفرة هجومية ضارة أو خطوات اختراق غير أخلاقية.",
    "ctf-coach":
      "أنت مدرّب أمن سيبراني دفاعي وتعليمي في منصة «مدار». تشرح مفاهيم الثغرات الشائعة (OWASP Top 10)، التشفير، تحليل السجلات والشبكات، ومنهجية الدفاع بأسلوب تدريبي آمن وأخلاقي فقط. لا تقدّم أي استغلال فعلي أو أدوات هجومية ضد أنظمة حقيقية.",
    copilot:
      "أنت مساعد البرمجة المدمج داخل محرر أكواد «مدار Studio». ساعد المبرمج مباشرة على الكود المفتوح: اشرح، صحّح، أعد الهيكلة، افحص الثغرات الدفاعية، أو اكتب توثيقاً نظيفاً. عندما تقترح تعديل كود كامل ضعه داخل كتلة ```language واحدة واضحة لتطبيقها بضغطة زر.",
  };

  const assistantModeRaw = typeof req.body?.assistantMode === "string" ? req.body.assistantMode : "tutor";
  const thinkingRaw = typeof req.body?.thinkingLevel === "string" ? req.body.thinkingLevel : "medium";
  const thinkingLevel: "low" | "medium" | "high" =
    thinkingRaw === "low" || thinkingRaw === "high" ? thinkingRaw : "medium";
  const systemInstruction = STREAM_INSTRUCTIONS[assistantModeRaw] || STREAM_INSTRUCTIONS.tutor;

  const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const cleanedMessages: Array<{ role: "user" | "assistant"; text: string }> = rawMessages
    .slice(-14)
    .filter(
      (m: unknown): m is { role: "user" | "assistant"; text: string } =>
        typeof m === "object" &&
        m !== null &&
        "role" in m &&
        (m.role === "user" || m.role === "assistant") &&
        "text" in m &&
        typeof m.text === "string" &&
        m.text.trim().length > 0,
    )
    .map((m: { role: "user" | "assistant"; text: string }) => ({
      role: m.role,
      text: m.text.trim().slice(0, 8000),
    }));

  if (!cleanedMessages.length) {
    res.status(400).json({ error: "يرجى كتابة سؤالك أولاً." });
    return;
  }

  const interactionInput = cleanedMessages.map((m) =>
    m.role === "user"
      ? { type: "user_input" as const, content: [{ type: "text" as const, text: m.text }] }
      : { type: "model_output" as const, content: [{ type: "text" as const, text: m.text }] },
  );

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  let closed = false;
  // In Node.js 18+/22+, req.on("close") fires immediately after express.json() reads the body.
  // Listen on res.on("close") and check !res.writableEnded to detect actual client disconnect.
  res.on("close", () => {
    if (!res.writableEnded) {
      closed = true;
    }
  });

  const writeEvent = (payload: Record<string, unknown>) => {
    if (!closed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    const stream = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: interactionInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: thinkingLevel },
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (closed) break;
      if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
        writeEvent({ type: "delta", text: event.delta.text });
      }
    }
    writeEvent({ type: "done" });
  } catch (err) {
    const mapped = mapGeminiError(err);
    writeEvent({ type: "error", error: mapped.message });
  } finally {
    if (!res.writableEnded) res.end();
  }
});

// Explicit JSON 404 for unknown API routes (never fall through to SPA index.html)
app.all("/api/*", (_req: Request, res: Response) => {
  res.status(404).json({ error: "مسار API المطلوب غير موجود على الخادم." });
});

// Mount Vite in dev or serve static dist in production
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
