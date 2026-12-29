import type { AssistantMode, ThinkingDepth } from "../types/app";

export interface StreamAiChatOptions {
  assistantMode: AssistantMode | "copilot";
  thinkingLevel: ThinkingDepth;
  messages: Array<{ role: "user" | "assistant"; text: string }>;
  signal?: AbortSignal;
  onDelta: (accumulated: string) => void;
}

export interface StreamAiChatResult {
  text: string;
  error?: string;
  usedFallback?: boolean;
}

async function readErrorMessage(res: Response): Promise<string> {
  const raw = await res.text().catch(() => "");
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed?.error) return parsed.error;
    } catch {
      // ignore non-JSON body
    }
  }
  if (res.status === 403) {
    return "المشروع المرتبط بمفتاح Gemini يحتاج تفعيل الفوترة (Billing). تحقّق من Settings > Secrets.";
  }
  if (res.status === 429) {
    return "تم الوصول لحد الاستخدام المؤقت. انتظر لحظات ثم أعد المحاولة.";
  }
  if (res.status === 503) {
    return "خدمة الذكاء الاصطناعي غير متاحة حالياً. تحقّق من مفتاح GEMINI_API_KEY في Settings > Secrets.";
  }
  if (res.status === 404) {
    const healthOk = await fetch("/api/health", { cache: "no-store" })
      .then((r) => r.ok)
      .catch(() => false);
    if (!healthOk) {
      return "هذا الرابط يفتح نسخة بدون خادم خلفي (Backend) مفعّل، لذا تتوقف مسارات /api/. افتح رابط المعاينة المباشرة (Dev) أو أعد نشر التطبيق لتشغيل الخادم.";
    }
    return "مسار خدمة الذكاء الاصطناعي غير متاح على الخادم الحالي. أعد تشغيل الخادم أو حدّث الصفحة.";
  }
  return `تعذر الحصول على رد من الخادم (رمز ${res.status}). أعد المحاولة بعد قليل.`;
}

async function callNonStreamingFallback(options: StreamAiChatOptions): Promise<StreamAiChatResult> {
  const res = await fetch("/api/ai/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "chat",
      assistantMode: options.assistantMode === "copilot" ? "debugger" : options.assistantMode,
      thinkingLevel: options.thinkingLevel,
      messages: options.messages,
    }),
    signal: options.signal,
  });

  if (!res.ok) {
    return { text: "", error: await readErrorMessage(res), usedFallback: true };
  }

  const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
  if (data.reply && data.reply.trim()) {
    options.onDelta(data.reply);
    return { text: data.reply, usedFallback: true };
  }
  return {
    text: "",
    error: data.error || "لم يُرجع المساعد إجابة نصية صالحة. أعد المحاولة.",
    usedFallback: true,
  };
}

export async function streamAiChat(options: StreamAiChatOptions): Promise<StreamAiChatResult> {
  let res: Response;
  try {
    res = await fetch("/api/ai/chat-stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        assistantMode: options.assistantMode,
        thinkingLevel: options.thinkingLevel,
        messages: options.messages,
      }),
      signal: options.signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      return { text: "" };
    }
    return {
      text: "",
      error: "تعذر الاتصال بخادم المنصة. تحقّق من اتصالك بالإنترنت ثم أعد المحاولة.",
    };
  }

  const contentType = res.headers.get("content-type") || "";
  if (!res.ok || !res.body || !contentType.includes("text/event-stream")) {
    // If proxy/host buffered or blocked SSE, try non-streaming JSON endpoint once
    if (res.status !== 403 && res.status !== 429 && res.status !== 400 && res.status !== 503) {
      return callNonStreamingFallback(options);
    }
    return { text: "", error: await readErrorMessage(res) };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let accumulated = "";
  let streamError: string | undefined;

  const handleChunk = (chunk: string) => {
    const line = chunk.trim();
    if (!line.startsWith("data:")) return;
    try {
      const payload = JSON.parse(line.slice(5).trim()) as {
        type: string;
        text?: string;
        error?: string;
      };
      if (payload.type === "delta" && payload.text) {
        accumulated += payload.text;
        options.onDelta(accumulated);
      } else if (payload.type === "error" && payload.error) {
        streamError = payload.error;
      }
    } catch {
      // skip malformed chunk
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() || "";
    for (const chunk of events) {
      handleChunk(chunk);
    }
  }
  if (buffer.trim()) {
    handleChunk(buffer);
  }

  if (accumulated.trim()) {
    return { text: accumulated };
  }
  if (streamError) {
    return { text: "", error: streamError };
  }
  // Stream closed without deltas or explicit error — retry once via JSON endpoint
  return callNonStreamingFallback(options);
}
