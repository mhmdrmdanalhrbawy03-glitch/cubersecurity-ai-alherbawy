import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  ChevronRight,
  Code2,
  Download,
  Eye,
  FileCode2,
  FilePlus2,
  FolderOpen,
  Layers,
  Loader2,
  Moon,
  PanelBottom,
  PanelLeft,
  Play,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Square,
  Sun,
  Terminal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { CodeMirrorPane } from "./CodeMirrorPane";
import { SafeMarkdown } from "./SafeMarkdown";
import {
  IDE_TEMPLATES,
  extFromAiLang,
  getLanguageFromPath,
  type IdeFile,
} from "../data/ideTemplates";
import { detectSecrets, scanCodeStatic } from "../utils/securityScanners";

interface IncomingCodePayload {
  code: string;
  lang: string;
  filename?: string;
  nonce: number;
}

interface CodeStudioProps {
  incomingCode?: IncomingCodePayload | null;
  onIncomingConsumed?: () => void;
  onOpenWebGuide?: () => void;
}

interface ConsoleEntry {
  id: string;
  level: "log" | "warn" | "error" | "info";
  text: string;
  time: string;
}

interface CopilotMsg {
  id: string;
  role: "user" | "assistant";
  text: string;
}

type ActivityPanel = "explorer" | "search" | "templates" | "problems" | "settings";
type BottomTab = "console" | "problems";

const IDE_STORAGE_KEY = "madar_vscode_workspace_v1";

function loadInitialWorkspace(): { templateId: string; files: IdeFile[] } {
  try {
    const raw = localStorage.getItem(IDE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { templateId?: string; files?: IdeFile[] };
      if (Array.isArray(parsed.files) && parsed.files.length > 0) {
        return {
          templateId: parsed.templateId || "web-rtl",
          files: parsed.files,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  const tpl = IDE_TEMPLATES[0];
  return {
    templateId: tpl.id,
    files: tpl.files.map((f, i) => ({ id: `f_${tpl.id}_${i}`, path: f.path, content: f.content })),
  };
}

function buildConsoleBridgeScript(): string {
  return `<script>
(function() {
  const send = (level, args) => {
    try {
      const text = Array.from(args).map((a) => {
        if (typeof a === 'object' && a !== null) {
          try { return JSON.stringify(a, null, 2); } catch { return String(a); }
        }
        return String(a);
      }).join(' ');
      parent.postMessage({ __madarIdeConsole: true, level, text }, '*');
    } catch {}
  };
  const origLog = console.log, origWarn = console.warn, origErr = console.error;
  console.log = function() { send('log', arguments); origLog.apply(console, arguments); };
  console.warn = function() { send('warn', arguments); origWarn.apply(console, arguments); };
  console.error = function() { send('error', arguments); origErr.apply(console, arguments); };
  window.addEventListener('error', function(e) {
    send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
})();
</script>`;
}

function buildHtmlPreviewDoc(files: IdeFile[], entryHtmlPath: string): string {
  const htmlFile = files.find((f) => f.path === entryHtmlPath) || files.find((f) => f.path.endsWith(".html"));
  if (!htmlFile) return "";

  let doc = htmlFile.content;
  const bridge = buildConsoleBridgeScript();

  // Inline referenced local CSS files
  doc = doc.replace(/<link[^>]*href=["']([^"']+)["'][^>]*>/gi, (match, href) => {
    if (/^(https?:|\/\/)/i.test(href)) return match;
    const clean = href.replace(/^\.?\//, "");
    const cssFile = files.find((f) => f.path.toLowerCase() === clean.toLowerCase());
    if (cssFile) {
      return `<style>/* ${cssFile.path} */\n${cssFile.content}\n</style>`;
    }
    return match;
  });

  // Inline referenced local JS files safely
  doc = doc.replace(/<script[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (match, src) => {
    if (/^(https?:|\/\/)/i.test(src)) return match;
    const clean = src.replace(/^\.?\//, "");
    const jsFile = files.find((f) => f.path.toLowerCase() === clean.toLowerCase());
    if (jsFile) {
      return `<script>/* ${jsFile.path} */\n${jsFile.content}\n</script>`;
    }
    return match;
  });

  if (/<head[^>]*>/i.test(doc)) {
    doc = doc.replace(/<head([^>]*)>/i, `<head$1>\n${bridge}`);
  } else {
    doc = `${bridge}\n${doc}`;
  }
  return doc;
}

function buildJsRunnerDoc(code: string): string {
  const bridge = buildConsoleBridgeScript();
  const safeCode = code.replace(/<\/script>/gi, "<\\/script>");
  return `<!DOCTYPE html><html><head><meta charset="utf-8" />${bridge}</head><body style="background:#0f172a;color:#94a3b8;font-family:monospace;padding:12px;font-size:12px;">Running JavaScript...<script>try { ${safeCode} } catch (err) { console.error(err && err.stack ? err.stack : String(err)); }</script></body></html>`;
}

export function CodeStudio({ incomingCode, onIncomingConsumed, onOpenWebGuide }: CodeStudioProps) {
  const initialWs = useMemo(() => loadInitialWorkspace(), []);
  const [templateId, setTemplateId] = useState(initialWs.templateId);
  const [files, setFiles] = useState<IdeFile[]>(initialWs.files);
  const [openTabs, setOpenTabs] = useState<string[]>(() => initialWs.files.slice(0, 3).map((f) => f.id));
  const [activeFileId, setActiveFileId] = useState<string>(() => initialWs.files[0]?.id || "");
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});

  // Layout & UI state
  const [ideTheme, setIdeTheme] = useState<"dark" | "light">("dark");
  const [fontSize, setFontSize] = useState(14);
  const [wordWrap, setWordWrap] = useState(false);
  const [tabSize, setTabSize] = useState<2 | 4>(2);
  const [autoPreview, setAutoPreview] = useState(true);

  const [activityPanel, setActivityPanel] = useState<ActivityPanel>("explorer");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [bottomOpen, setBottomOpen] = useState(true);
  const [bottomTab, setBottomTab] = useState<BottomTab>("console");
  const [copilotOpen, setCopilotOpen] = useState(true);

  // Explorer controls
  const [creatingFile, setCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [pendingTemplateId, setPendingTemplateId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Cursor & Jump
  const [cursor, setCursor] = useState({ line: 1, col: 1, selected: 0 });
  const [jumpToLine, setJumpToLine] = useState<{ line: number; nonce: number } | null>(null);

  // Command palette
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");

  // Preview & Console
  const [previewDoc, setPreviewDoc] = useState("");
  const [previewKey, setPreviewKey] = useState(0);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([
    {
      id: "init",
      level: "info",
      text: "مدار Studio جاهز — اضغط Run لتشغيل المشروع أو عدّل الكود لمعاينة مباشرة.",
      time: new Date().toLocaleTimeString("en-GB"),
    },
  ]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // AI Copilot state
  const [copilotMessages, setCopilotMessages] = useState<CopilotMsg[]>([
    {
      id: "c_welcome",
      role: "assistant",
      text: "أنا مساعد البرمجة المدمج داخل **مدار Studio**. أرى الملف المفتوح حالياً ويمكنني شرحه أو اكتشاف أخطائه وثغراته أو إعادة كتابته وتطبيقه مباشرة.",
    },
  ]);
  const [copilotInput, setCopilotInput] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const copilotAbortRef = useRef<AbortController | null>(null);
  const copilotEndRef = useRef<HTMLDivElement>(null);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) || files[0],
    [files, activeFileId],
  );
  const activeLang = useMemo(
    () => getLanguageFromPath(activeFile?.path || "file.txt"),
    [activeFile?.path],
  );

  // Persist workspace to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(IDE_STORAGE_KEY, JSON.stringify({ templateId, files }));
    } catch {
      // ignore quota errors
    }
  }, [templateId, files]);

  // Brief toast notice in status bar
  const flashNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  // Listen to isolated iframe console bridge
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { __madarIdeConsole?: boolean; level?: ConsoleEntry["level"]; text?: string };
      if (!data || !data.__madarIdeConsole || typeof data.text !== "string") return;
      const msgText = data.text;
      const level = data.level === "error" || data.level === "warn" || data.level === "info" ? data.level : "log";
      setConsoleLogs((prev) => [
        ...prev.slice(-120),
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          level,
          text: msgText.slice(0, 1000),
          time: new Date().toLocaleTimeString("en-GB"),
        },
      ]);
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  // Keyboard shortcuts: Ctrl+P / Ctrl+Shift+P, Ctrl+S
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        setPaletteQuery("");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (activeFile) {
          setDirtyIds((d) => ({ ...d, [activeFile.id]: false }));
          flashNotice(`تم حفظ ${activeFile.path} محلياً`);
        }
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeFile, flashNotice]);

  // Accept incoming code from AI Assistant or Languages Hub
  useEffect(() => {
    if (!incomingCode) return;
    const ext = extFromAiLang(incomingCode.lang);
    const suggested = incomingCode.filename || `snippet_${files.length + 1}.${ext}`;
    const existing = files.find((f) => f.path === suggested);
    if (existing) {
      setFiles((prev) => prev.map((f) => (f.id === existing.id ? { ...f, content: incomingCode.code } : f)));
      setActiveFileId(existing.id);
      setOpenTabs((t) => (t.includes(existing.id) ? t : [...t, existing.id]));
    } else {
      const id = `f_ai_${Date.now()}`;
      setFiles((prev) => [...prev, { id, path: suggested, content: incomingCode.code }]);
      setOpenTabs((t) => [...t, id]);
      setActiveFileId(id);
    }
    flashNotice(`تم فتح الكود في ${suggested}`);
    onIncomingConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingCode?.nonce]);

  // Live security & code problems across workspace
  const allProblems = useMemo(() => {
    const items: Array<{
      fileId: string;
      filePath: string;
      line: number;
      severity: "low" | "medium" | "high" | "critical";
      category: string;
      message: string;
      fix: string;
    }> = [];
    for (const file of files) {
      const codeFindings = scanCodeStatic(file.content);
      for (const cf of codeFindings) {
        items.push({
          fileId: file.id,
          filePath: file.path,
          line: cf.line,
          severity: cf.severity,
          category: cf.category,
          message: cf.message,
          fix: cf.fix,
        });
      }
      const secrets = detectSecrets(file.content);
      for (const sf of secrets) {
        items.push({
          fileId: file.id,
          filePath: file.path,
          line: sf.line,
          severity: sf.severity,
          category: sf.type,
          message: `رُصد سر محتمل (${sf.maskedValue})`,
          fix: sf.advice,
        });
      }
    }
    return items;
  }, [files]);

  const activeFileProblems = useMemo(
    () => allProblems.filter((p) => p.fileId === activeFile?.id),
    [allProblems, activeFile?.id],
  );

  // Global text search across all files
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ fileId: string; filePath: string; line: number; preview: string }> = [];
    for (const file of files) {
      const lines = file.content.split(/\r?\n/);
      lines.forEach((lineText, idx) => {
        if (lineText.toLowerCase().includes(q) && results.length < 60) {
          results.push({
            fileId: file.id,
            filePath: file.path,
            line: idx + 1,
            preview: lineText.trim().slice(0, 100),
          });
        }
      });
    }
    return results;
  }, [files, searchQuery]);

  // Run workspace preview or JS runner
  const runProject = useCallback(
    (clearFirst = true) => {
      const hasHtml = files.some((f) => f.path.toLowerCase().endsWith(".html"));
      const isJsFile = activeFile?.path.toLowerCase().endsWith(".js");

      if (clearFirst) {
        setConsoleLogs([]);
      }

      if (hasHtml && !isJsFile) {
        const htmlEntry = files.find((f) => f.path.toLowerCase() === "index.html") || files.find((f) => f.path.endsWith(".html"));
        if (htmlEntry) {
          setPreviewDoc(buildHtmlPreviewDoc(files, htmlEntry.path));
          setPreviewOpen(true);
          setPreviewKey((k) => k + 1);
          setBottomOpen(true);
          setBottomTab("console");
          return;
        }
      }

      if (isJsFile && activeFile) {
        setPreviewDoc(buildJsRunnerDoc(activeFile.content));
        setPreviewKey((k) => k + 1);
        setBottomOpen(true);
        setBottomTab("console");
        setConsoleLogs((prev) => [
          ...prev,
          { id: `run_${Date.now()}`, level: "info", text: `> Running ${activeFile.path}...`, time: new Date().toLocaleTimeString("en-GB") },
        ]);
        return;
      }

      if (hasHtml) {
        const htmlEntry = files.find((f) => f.path.toLowerCase() === "index.html") || files.find((f) => f.path.endsWith(".html"));
        if (htmlEntry) {
          setPreviewDoc(buildHtmlPreviewDoc(files, htmlEntry.path));
          setPreviewOpen(true);
          setPreviewKey((k) => k + 1);
          setBottomOpen(true);
          setBottomTab("console");
          return;
        }
      }

      setBottomOpen(true);
      setBottomTab("console");
      setConsoleLogs((prev) => [
        ...prev,
        {
          id: `info_${Date.now()}`,
          level: "warn",
          text: `لغة ${activeLang.label} تحتاج مفسراً خارج المتصفح. يمكنك فحصها بمساعد الذكاء الاصطناعي أو تشغيل ملفات HTML/JS مباشرة هنا.`,
          time: new Date().toLocaleTimeString("en-GB"),
        },
      ]);
    },
    [files, activeFile, activeLang.label],
  );

  // Auto-refresh HTML preview when files change
  useEffect(() => {
    if (!autoPreview || !previewOpen) return;
    const hasHtml = files.some((f) => f.path.toLowerCase().endsWith(".html"));
    if (!hasHtml) return;
    const timer = setTimeout(() => {
      const htmlEntry = files.find((f) => f.path.toLowerCase() === "index.html") || files.find((f) => f.path.endsWith(".html"));
      if (htmlEntry) {
        setPreviewDoc(buildHtmlPreviewDoc(files, htmlEntry.path));
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [files, autoPreview, previewOpen]);

  // Auto-scroll Copilot
  useEffect(() => {
    copilotEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [copilotMessages, copilotLoading]);

  // File CRUD operations
  const openFile = (fileId: string, line?: number) => {
    setActiveFileId(fileId);
    setOpenTabs((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
    if (line) {
      setJumpToLine({ line, nonce: Date.now() });
    }
  };

  const closeTab = (fileId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenTabs((prev) => {
      const next = prev.filter((id) => id !== fileId);
      if (activeFileId === fileId) {
        setActiveFileId(next[next.length - 1] || files[0]?.id || "");
      }
      return next;
    });
  };

  const updateActiveContent = (nextContent: string) => {
    if (!activeFile) return;
    setFiles((prev) => prev.map((f) => (f.id === activeFile.id ? { ...f, content: nextContent } : f)));
    setDirtyIds((d) => ({ ...d, [activeFile.id]: true }));
  };

  const createFile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFileName.trim().replace(/^\/+/, "");
    if (!cleaned) return;
    if (files.some((f) => f.path.toLowerCase() === cleaned.toLowerCase())) {
      flashNotice("يوجد ملف بنفس الاسم بالفعل");
      return;
    }
    const id = `f_${Date.now()}`;
    setFiles((prev) => [...prev, { id, path: cleaned, content: "" }]);
    setOpenTabs((t) => [...t, id]);
    setActiveFileId(id);
    setNewFileName("");
    setCreatingFile(false);
    flashNotice(`تم إنشاء ${cleaned}`);
  };

  const commitRename = (fileId: string) => {
    const cleaned = renameValue.trim().replace(/^\/+/, "");
    if (cleaned && !files.some((f) => f.id !== fileId && f.path.toLowerCase() === cleaned.toLowerCase())) {
      setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, path: cleaned } : f)));
      flashNotice(`أُعيدت التسمية إلى ${cleaned}`);
    }
    setRenamingId(null);
  };

  const deleteFile = (fileId: string) => {
    if (files.length <= 1) {
      flashNotice("يجب الإبقاء على ملف واحد على الأقل");
      return;
    }
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== fileId);
      setOpenTabs((tabs) => {
        const nextTabs = tabs.filter((id) => id !== fileId);
        if (activeFileId === fileId) {
          setActiveFileId(nextTabs[0] || next[0]?.id || "");
        }
        return nextTabs;
      });
      return next;
    });
  };

  const loadTemplate = (id: string) => {
    const tpl = IDE_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    const nextFiles = tpl.files.map((f, i) => ({ id: `f_${tpl.id}_${Date.now()}_${i}`, path: f.path, content: f.content }));
    setTemplateId(tpl.id);
    setFiles(nextFiles);
    setOpenTabs(nextFiles.slice(0, 3).map((f) => f.id));
    setActiveFileId(nextFiles[0].id);
    setDirtyIds({});
    setPendingTemplateId(null);
    if (tpl.entryHtml) {
      setPreviewDoc(buildHtmlPreviewDoc(nextFiles, tpl.entryHtml));
      setPreviewOpen(true);
    } else {
      setPreviewOpen(false);
    }
    setConsoleLogs([
      {
        id: `tpl_${Date.now()}`,
        level: "info",
        text: `تم تحميل قالب: ${tpl.name}`,
        time: new Date().toLocaleTimeString("en-GB"),
      },
    ]);
    flashNotice(`تم تحميل ${tpl.name}`);
  };

  const formatActiveFile = () => {
    if (!activeFile) return;
    if (activeFile.path.toLowerCase().endsWith(".json")) {
      try {
        const formatted = JSON.stringify(JSON.parse(activeFile.content), null, tabSize);
        updateActiveContent(formatted);
        flashNotice("تم تنسيق JSON بنجاح");
      } catch {
        flashNotice("خطأ في صيغة JSON — تعذر التنسيق");
      }
      return;
    }
    // Simple safe trim-trailing-whitespace formatter
    const formatted = activeFile.content
      .split(/\r?\n/)
      .map((line) => line.replace(/[ \t]+$/g, ""))
      .join("\n");
    updateActiveContent(formatted);
    flashNotice("تم تنظيف المسافات الزائدة");
  };

  const downloadActiveFile = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile.path.split("/").pop() || "code.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportBundledHtml = () => {
    const htmlEntry = files.find((f) => f.path.toLowerCase().endsWith(".html"));
    if (!htmlEntry) {
      downloadActiveFile();
      return;
    }
    const bundled = buildHtmlPreviewDoc(files, htmlEntry.path);
    const blob = new Blob([bundled], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "madar-project.html";
    a.click();
    URL.revokeObjectURL(url);
    flashNotice("تم تصدير الموقع كملف HTML واحد");
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300_000) {
      flashNotice("حجم الملف أكبر من 300KB");
      e.target.value = "";
      return;
    }
    const text = await file.text();
    const id = `f_up_${Date.now()}`;
    setFiles((prev) => [...prev, { id, path: file.name, content: text }]);
    setOpenTabs((t) => [...t, id]);
    setActiveFileId(id);
    flashNotice(`تم استيراد ${file.name}`);
    e.target.value = "";
  };

  // Streaming AI Copilot inside IDE
  const askCopilot = async (promptText: string, includeFile = true) => {
    const trimmed = promptText.trim();
    if (!trimmed || copilotLoading) return;

    const contextualText =
      includeFile && activeFile
        ? `${trimmed}\n\n--- الملف الحالي: ${activeFile.path} (${activeLang.label}) ---\n\`\`\`${activeLang.id}\n${activeFile.content.slice(0, 6000)}\n\`\`\``
        : trimmed;

    const userMsg: CopilotMsg = { id: `cu_${Date.now()}`, role: "user", text: trimmed };
    const aiMsgId = `ca_${Date.now()}`;
    const apiMessages = [
      ...copilotMessages.filter((m) => m.id !== "c_welcome").slice(-6).map((m) => ({ role: m.role, text: m.text })),
      { role: "user" as const, text: contextualText },
    ];

    setCopilotMessages((prev) => [...prev, userMsg, { id: aiMsgId, role: "assistant", text: "" }]);
    setCopilotInput("");
    setCopilotLoading(true);
    setCopilotOpen(true);

    const controller = new AbortController();
    copilotAbortRef.current = controller;

    try {
      const res = await fetch("/api/ai/chat-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assistantMode: "copilot",
          thinkingLevel: "medium",
          messages: apiMessages,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        setCopilotMessages((prev) =>
          prev.map((m) => (m.id === aiMsgId ? { ...m, text: errData.error || "تعذر الاتصال بمساعد البرمجة حالياً." } : m)),
        );
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";
      let receivedError = false;

      const handleChunk = (chunk: string) => {
        const line = chunk.trim();
        if (!line.startsWith("data:")) return;
        try {
          const payload = JSON.parse(line.slice(5).trim()) as { type: string; text?: string; error?: string };
          if (payload.type === "delta" && payload.text) {
            accumulated += payload.text;
            setCopilotMessages((prev) => prev.map((m) => (m.id === aiMsgId ? { ...m, text: accumulated } : m)));
          } else if (payload.type === "error" && payload.error) {
            receivedError = true;
            setCopilotMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? { ...m, text: payload.error || "حدث خطأ." } : m)),
            );
          }
        } catch {
          // ignore malformed chunk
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
      if (!accumulated.trim() && !receivedError) {
        setCopilotMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? { ...m, text: "لم تصل إجابة من الخادم. تحقّق من مفتاح Gemini في Settings > Secrets ثم أعد المحاولة." }
              : m,
          ),
        );
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setCopilotMessages((prev) =>
          prev.map((m) => (m.id === aiMsgId ? { ...m, text: m.text || "انقطع الاتصال أثناء استقبال الإجابة." } : m)),
        );
      }
    } finally {
      setCopilotLoading(false);
      copilotAbortRef.current = null;
    }
  };

  // Palette items
  const paletteItems = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const fileItems = files.map((f) => ({
      id: `file:${f.id}`,
      label: f.path,
      kind: "ملف",
      action: () => {
        openFile(f.id);
        setPaletteOpen(false);
      },
    }));
    const cmdItems = [
      { id: "cmd:run", label: "تشغيل المشروع (Run / Preview)", kind: "أمر", action: () => { runProject(); setPaletteOpen(false); } },
      { id: "cmd:format", label: "تنسيق الملف الحالي (Format)", kind: "أمر", action: () => { formatActiveFile(); setPaletteOpen(false); } },
      { id: "cmd:theme", label: "تبديل مظهر المحرر (Dark / Light)", kind: "أمر", action: () => { setIdeTheme((t) => (t === "dark" ? "light" : "dark")); setPaletteOpen(false); } },
      { id: "cmd:ai", label: "فحص ثغرات الملف بالمساعد الذكي", kind: "AI", action: () => { void askCopilot("افحص هذا الملف بحثاً عن أي أخطاء أو ثغرات أمنية واقترح النسخة المصححة."); setPaletteOpen(false); } },
      { id: "cmd:term", label: "إظهار/إخفاء الطرفية (Console)", kind: "عرض", action: () => { setBottomOpen((o) => !o); setPaletteOpen(false); } },
      { id: "cmd:export", label: "تصدير الموقع كملف HTML", kind: "ملف", action: () => { exportBundledHtml(); setPaletteOpen(false); } },
    ];
    return [...fileItems, ...cmdItems].filter((item) => !q || item.label.toLowerCase().includes(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paletteQuery, files, activeFile]);

  const isDark = ideTheme === "dark";
  const chromeBg = isDark ? "bg-[#1e1e1e] text-[#cccccc]" : "bg-[#f3f3f3] text-[#1e293b]";
  const barBg = isDark ? "bg-[#323233] border-[#3c3c3c]" : "bg-[#e5e7eb] border-[#cbd5e1]";
  const activityBg = isDark ? "bg-[#333333] border-[#3c3c3c]" : "bg-[#f1f5f9] border-[#cbd5e1]";
  const sideBg = isDark ? "bg-[#252526] border-[#3c3c3c]" : "bg-[#f8fafc] border-[#cbd5e1]";
  const tabBarBg = isDark ? "bg-[#252526] border-[#3c3c3c]" : "bg-[#eef2f6] border-[#cbd5e1]";
  const panelBg = isDark ? "bg-[#1e1e1e] border-[#3c3c3c]" : "bg-white border-[#cbd5e1]";
  const hoverBg = isDark ? "hover:bg-[#2a2d2e]" : "hover:bg-slate-200/70";
  const activeTplName = IDE_TEMPLATES.find((t) => t.id === templateId)?.name || "Workspace";

  return (
    <section
      dir="ltr"
      className={`w-full flex flex-col ${chromeBg} select-none border-b border-slate-800`}
      style={{ height: "calc(100vh - 64px)", minHeight: "620px" }}
    >
      {/* Hidden file uploader */}
      <input ref={uploadRef} type="file" className="hidden" onChange={handleUploadFile} />

      {/* VS Code Title / Action Bar */}
      <div className={`h-10 px-3 border-b flex items-center justify-between gap-3 shrink-0 ${barBg}`}>
        <div className="flex items-center gap-2 min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 mr-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
          </div>
          <Code2 className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="text-xs font-bold truncate">Madar Studio</span>
          <span className="hidden md:inline text-[11px] opacity-60 truncate">— {activeTplName}</span>
        </div>

        {/* Center Command Palette Trigger */}
        <button
          type="button"
          onClick={() => {
            setPaletteOpen(true);
            setPaletteQuery("");
          }}
          className={`hidden md:flex items-center justify-between gap-4 px-3 py-1 rounded-md text-[11px] w-72 border cursor-pointer ${
            isDark
              ? "bg-[#3c3c3c] border-[#4b4b4b] text-[#cccccc] hover:bg-[#464647]"
              : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <Search className="w-3 h-3 opacity-70" />
            <span>Search files & commands...</span>
          </span>
          <kbd className="text-[10px] opacity-60 font-mono">Ctrl+P</kbd>
        </button>

        {/* Right Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => runProject()}
            title="Run / Preview"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
          >
            <Play className="w-3 h-3 fill-current" />
            <span className="hidden sm:inline">Run</span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            title="Toggle Sidebar"
            className={`p-1.5 rounded cursor-pointer ${sidebarOpen ? "text-sky-400" : "opacity-60"} ${hoverBg}`}
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setBottomOpen((s) => !s)}
            title="Toggle Terminal"
            className={`p-1.5 rounded cursor-pointer ${bottomOpen ? "text-sky-400" : "opacity-60"} ${hoverBg}`}
          >
            <PanelBottom className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen((s) => !s)}
            title="Toggle Live Preview"
            className={`p-1.5 rounded cursor-pointer ${previewOpen ? "text-sky-400" : "opacity-60"} ${hoverBg}`}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCopilotOpen((s) => !s)}
            title="Toggle AI Copilot"
            className={`p-1.5 rounded cursor-pointer ${copilotOpen ? "text-sky-400" : "opacity-60"} ${hoverBg}`}
          >
            <Bot className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIdeTheme((t) => (t === "dark" ? "light" : "dark"))}
            title="Switch Editor Theme"
            className={`p-1.5 rounded cursor-pointer ${hoverBg}`}
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={exportBundledHtml}
            title="Export Project / File"
            className={`p-1.5 rounded cursor-pointer ${hoverBg}`}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Workbench Area */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Activity Bar */}
        <aside className={`w-11 border-r flex flex-col items-center justify-between py-2 shrink-0 ${activityBg}`}>
          <div className="flex flex-col items-center gap-1">
            {(
              [
                { id: "explorer", icon: FolderOpen, title: "Explorer" },
                { id: "search", icon: Search, title: "Search" },
                { id: "templates", icon: Layers, title: "Templates" },
                { id: "problems", icon: ShieldAlert, title: "Security & Problems" },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = sidebarOpen && activityPanel === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.title}
                  onClick={() => {
                    if (active) {
                      setSidebarOpen(false);
                    } else {
                      setActivityPanel(item.id);
                      setSidebarOpen(true);
                    }
                  }}
                  className={`relative w-11 h-10 flex items-center justify-center cursor-pointer transition-colors ${
                    active
                      ? isDark
                        ? "text-white border-l-2 border-sky-400"
                        : "text-blue-700 border-l-2 border-blue-700"
                      : "opacity-60 hover:opacity-100"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.id === "problems" && allProblems.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[15px] h-[15px] px-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-bold flex items-center justify-center">
                      {allProblems.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              title="Settings"
              onClick={() => {
                setActivityPanel("settings");
                setSidebarOpen(true);
              }}
              className={`w-11 h-10 flex items-center justify-center cursor-pointer ${
                sidebarOpen && activityPanel === "settings" ? "text-sky-400" : "opacity-60 hover:opacity-100"
              }`}
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </aside>

        {/* Left Sidebar */}
        {sidebarOpen && (
          <aside className={`w-56 sm:w-60 border-r flex flex-col min-h-0 shrink-0 ${sideBg}`}>
            {activityPanel === "explorer" && (
              <>
                <div className="h-9 px-3 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider opacity-80 border-b border-inherit">
                  <span>Explorer</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="New File"
                      onClick={() => setCreatingFile((c) => !c)}
                      className={`p-1 rounded cursor-pointer ${hoverBg}`}
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Upload File"
                      onClick={() => uploadRef.current?.click()}
                      className={`p-1 rounded cursor-pointer ${hoverBg}`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Download Active File"
                      onClick={downloadActiveFile}
                      className={`p-1 rounded cursor-pointer ${hoverBg}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {creatingFile && (
                  <form onSubmit={createFile} className="p-2 border-b border-inherit flex gap-1">
                    <input
                      autoFocus
                      type="text"
                      value={newFileName}
                      onChange={(e) => setNewFileName(e.target.value)}
                      placeholder="script.js"
                      className={`flex-1 min-w-0 px-2 py-1 text-xs rounded border outline-none ${
                        isDark ? "bg-[#3c3c3c] border-sky-500 text-white" : "bg-white border-blue-600 text-slate-900"
                      }`}
                    />
                    <button type="submit" className="px-2 py-1 text-xs rounded bg-blue-600 text-white cursor-pointer">
                      <Check className="w-3 h-3" />
                    </button>
                  </form>
                )}

                <div className="flex-1 overflow-y-auto py-1">
                  {files.map((file) => {
                    const lang = getLanguageFromPath(file.path);
                    const isActive = file.id === activeFile?.id;
                    const fileWarnCount = allProblems.filter((p) => p.fileId === file.id).length;
                    return (
                      <div
                        key={file.id}
                        className={`group flex items-center justify-between px-3 py-1.5 text-xs cursor-pointer ${
                          isActive
                            ? isDark
                              ? "bg-[#37373d] text-white font-semibold"
                              : "bg-blue-100/80 text-blue-900 font-semibold"
                            : hoverBg
                        }`}
                        onClick={() => openFile(file.id)}
                      >
                        {renamingId === file.id ? (
                          <input
                            autoFocus
                            value={renameValue}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => commitRename(file.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") commitRename(file.id);
                              if (e.key === "Escape") setRenamingId(null);
                            }}
                            className="flex-1 min-w-0 px-1.5 py-0.5 text-xs rounded bg-[#3c3c3c] text-white border border-sky-500 outline-none"
                          />
                        ) : (
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: lang.color }}
                              aria-hidden="true"
                            />
                            <span className="truncate font-mono text-[12px]">{file.path}</span>
                            {dirtyIds[file.id] && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                          </div>
                        )}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 shrink-0">
                          {fileWarnCount > 0 && (
                            <span className="text-[10px] text-amber-400 font-bold">{fileWarnCount}</span>
                          )}
                          <button
                            type="button"
                            title="Rename"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRenamingId(file.id);
                              setRenameValue(file.path);
                            }}
                            className="p-0.5 hover:text-sky-400 cursor-pointer"
                          >
                            <FileCode2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteFile(file.id);
                            }}
                            className="p-0.5 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {onOpenWebGuide && (
                  <div className="p-2.5 border-t border-inherit">
                    <button
                      type="button"
                      dir="rtl"
                      onClick={onOpenWebGuide}
                      className={`w-full text-center text-[11px] py-1.5 px-2 rounded border transition-colors cursor-pointer ${
                        isDark
                          ? "border-[#3c3c3c] text-sky-400 hover:bg-[#2a2d2e]"
                          : "border-slate-300 text-blue-700 hover:bg-white"
                      }`}
                    >
                      دليل إنشاء المواقع (7 مراحل) ←
                    </button>
                  </div>
                )}
              </>
            )}

            {activityPanel === "search" && (
              <div className="flex flex-col flex-1 min-h-0">
                <div className="h-9 px-3 flex items-center text-[11px] font-bold uppercase tracking-wider opacity-80 border-b border-inherit">
                  Search Workspace
                </div>
                <div className="p-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find across files..."
                    className={`w-full px-2.5 py-1.5 text-xs rounded border outline-none ${
                      isDark ? "bg-[#3c3c3c] border-[#4b4b4b] text-white focus:border-sky-500" : "bg-white border-slate-300 focus:border-blue-600"
                    }`}
                  />
                </div>
                <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
                  {searchQuery && searchResults.length === 0 && (
                    <p className="text-[11px] opacity-60 px-1 py-2">No matches found.</p>
                  )}
                  {searchResults.map((res, idx) => (
                    <button
                      key={`${res.fileId}-${res.line}-${idx}`}
                      type="button"
                      onClick={() => openFile(res.fileId, res.line)}
                      className={`w-full text-left p-1.5 rounded text-[11px] cursor-pointer ${hoverBg}`}
                    >
                      <div className="flex justify-between gap-2 font-mono text-sky-400">
                        <span className="truncate">{res.filePath}</span>
                        <span>:{res.line}</span>
                      </div>
                      <p className="truncate opacity-75 font-mono mt-0.5">{res.preview}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activityPanel === "templates" && (
              <div className="flex flex-col flex-1 min-h-0">
                <div className="h-9 px-3 flex items-center text-[11px] font-bold uppercase tracking-wider opacity-80 border-b border-inherit">
                  Project Templates
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-2" dir="rtl">
                  {IDE_TEMPLATES.map((tpl) => {
                    const isCurrent = tpl.id === templateId;
                    const confirming = pendingTemplateId === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className={`p-2.5 rounded-lg border text-right space-y-1.5 ${
                          isCurrent
                            ? isDark
                              ? "border-sky-500/70 bg-sky-950/30"
                              : "border-blue-500 bg-blue-50"
                            : isDark
                              ? "border-[#3c3c3c] bg-[#1e1e1e]"
                              : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{tpl.name}</span>
                          <span className="text-[10px] font-mono opacity-70" dir="ltr">
                            {tpl.badge}
                          </span>
                        </div>
                        <p className="text-[11px] opacity-70 leading-relaxed">{tpl.subtitle}</p>
                        {confirming ? (
                          <div className="flex gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => loadTemplate(tpl.id)}
                              className="flex-1 py-1 text-[11px] font-semibold rounded bg-blue-600 text-white cursor-pointer"
                            >
                              تأكيد الاستبدال
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingTemplateId(null)}
                              className="px-2 py-1 text-[11px] rounded border border-slate-500 cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingTemplateId(tpl.id)}
                            className="w-full py-1 text-[11px] font-semibold rounded bg-slate-700 hover:bg-slate-600 text-white cursor-pointer"
                          >
                            {isCurrent ? "إعادة تحميل القالب" : "فتح القالب"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activityPanel === "problems" && (
              <div className="flex flex-col flex-1 min-h-0">
                <div className="h-9 px-3 flex items-center text-[11px] font-bold uppercase tracking-wider opacity-80 border-b border-inherit">
                  Security Audit ({allProblems.length})
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-2" dir="rtl">
                  {allProblems.length === 0 ? (
                    <div className="p-3 text-xs text-emerald-400 text-center">
                      لا توجد ثغرات أو أسرار مكشوفة في ملفات المشروع.
                    </div>
                  ) : (
                    allProblems.map((prob, idx) => (
                      <button
                        key={`${prob.fileId}-${prob.line}-${idx}`}
                        type="button"
                        onClick={() => openFile(prob.fileId, prob.line)}
                        className={`w-full text-right p-2 rounded border text-[11px] space-y-1 cursor-pointer ${
                          isDark ? "border-[#3c3c3c] bg-[#1e1e1e] hover:border-amber-500" : "border-slate-200 bg-white hover:border-amber-500"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-amber-400">{prob.category}</span>
                          <span className="font-mono text-[10px] opacity-70" dir="ltr">
                            {prob.filePath}:{prob.line}
                          </span>
                        </div>
                        <p className="opacity-80">{prob.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {activityPanel === "settings" && (
              <div className="flex flex-col flex-1 min-h-0">
                <div className="h-9 px-3 flex items-center text-[11px] font-bold uppercase tracking-wider opacity-80 border-b border-inherit">
                  Editor Settings
                </div>
                <div className="p-3 space-y-4 text-xs" dir="rtl">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>حجم الخط</span>
                      <span className="font-mono">{fontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={20}
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>التفاف الأسطر (Word Wrap)</span>
                    <input type="checkbox" checked={wordWrap} onChange={(e) => setWordWrap(e.target.checked)} className="accent-sky-500" />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span>تحديث المعاينة تلقائياً</span>
                    <input type="checkbox" checked={autoPreview} onChange={(e) => setAutoPreview(e.target.checked)} className="accent-sky-500" />
                  </label>
                  <div className="flex items-center justify-between">
                    <span>حجم المسافة البادئة</span>
                    <div className="flex gap-1">
                      {([2, 4] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setTabSize(sz)}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono cursor-pointer ${
                            tabSize === sz ? "bg-sky-600 text-white" : "border border-slate-500"
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadTemplate(templateId)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded border border-red-500/40 text-red-400 hover:bg-red-950/30 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة ضبط القالب</span>
                  </button>
                </div>
              </div>
            )}
          </aside>
        )}

        {/* Center Editor + Bottom Terminal */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Open Tabs Bar */}
          <div className={`h-9 border-b flex items-center overflow-x-auto shrink-0 ${tabBarBg}`}>
            {openTabs.map((tabId) => {
              const f = files.find((item) => item.id === tabId);
              if (!f) return null;
              const lang = getLanguageFromPath(f.path);
              const active = f.id === activeFile?.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFileId(f.id)}
                  className={`group h-full px-3 flex items-center gap-2 text-xs font-mono border-r whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? isDark
                        ? "bg-[#1e1e1e] text-white border-t-2 border-t-sky-400 border-r-[#3c3c3c]"
                        : "bg-white text-slate-900 border-t-2 border-t-blue-600 border-r-slate-300"
                      : isDark
                        ? "text-[#969696] border-r-[#3c3c3c] hover:bg-[#2d2d2d]"
                        : "text-slate-600 border-r-slate-300 hover:bg-slate-200/70"
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: lang.color }} aria-hidden="true" />
                  <span>{f.path.split("/").pop()}</span>
                  {dirtyIds[f.id] && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={`Close ${f.path}`}
                    onClick={(e) => closeTab(f.id, e)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") closeTab(f.id, e as unknown as React.MouseEvent);
                    }}
                    className="opacity-50 group-hover:opacity-100 hover:text-red-400 ml-1"
                  >
                    <X className="w-3 h-3" />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Breadcrumb Bar */}
          {activeFile && (
            <div className={`h-6 px-3 border-b flex items-center justify-between text-[11px] font-mono opacity-75 shrink-0 ${panelBg}`}>
              <div className="flex items-center gap-1 truncate">
                <span>madar-project</span>
                <ChevronRight className="w-3 h-3" />
                <span className={isDark ? "text-white" : "text-slate-900"}>{activeFile.path}</span>
              </div>
              <button
                type="button"
                onClick={formatActiveFile}
                className="text-[10px] hover:text-sky-400 cursor-pointer shrink-0"
              >
                Format
              </button>
            </div>
          )}

          {/* CodeMirror Editor Area */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeFile ? (
              <CodeMirrorPane
                value={activeFile.content}
                language={activeLang.id}
                theme={ideTheme}
                fontSize={fontSize}
                wordWrap={wordWrap}
                tabSize={tabSize}
                jumpToLine={jumpToLine}
                onChange={updateActiveContent}
                onCursorChange={setCursor}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-sm opacity-60">
                Select or create a file to start coding.
              </div>
            )}
          </div>

          {/* Bottom Integrated Console / Problems Panel */}
          {bottomOpen && (
            <div className={`h-44 border-t flex flex-col shrink-0 ${panelBg}`}>
              <div className={`h-8 px-3 border-b flex items-center justify-between text-[11px] shrink-0 ${sideBg}`}>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setBottomTab("console")}
                    className={`h-8 inline-flex items-center gap-1.5 border-b-2 cursor-pointer ${
                      bottomTab === "console" ? "border-sky-400 font-bold" : "border-transparent opacity-60"
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Console</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBottomTab("problems")}
                    className={`h-8 inline-flex items-center gap-1.5 border-b-2 cursor-pointer ${
                      bottomTab === "problems" ? "border-sky-400 font-bold" : "border-transparent opacity-60"
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Problems ({activeFileProblems.length})</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {bottomTab === "console" && (
                    <button
                      type="button"
                      onClick={() => setConsoleLogs([])}
                      className="text-[11px] opacity-60 hover:opacity-100 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setBottomOpen(false)}
                    className="opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 font-mono text-[12px] space-y-1">
                {bottomTab === "console" ? (
                  consoleLogs.length === 0 ? (
                    <p className="opacity-50">Console is empty. Click Run to execute HTML/JS.</p>
                  ) : (
                    consoleLogs.map((entry) => (
                      <div
                        key={entry.id}
                        className={`flex items-start gap-2 whitespace-pre-wrap break-all ${
                          entry.level === "error"
                            ? "text-red-400"
                            : entry.level === "warn"
                              ? "text-amber-400"
                              : entry.level === "info"
                                ? "text-sky-400"
                                : ""
                        }`}
                      >
                        <span className="opacity-45 text-[10px] shrink-0">{entry.time}</span>
                        <span>{entry.text}</span>
                      </div>
                    ))
                  )
                ) : activeFileProblems.length === 0 ? (
                  <p className="text-emerald-400">No static security or secret issues detected in {activeFile?.path}.</p>
                ) : (
                  activeFileProblems.map((p, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setJumpToLine({ line: p.line, nonce: Date.now() })}
                      className={`w-full text-left flex items-start gap-2 p-1 rounded cursor-pointer ${hoverBg}`}
                    >
                      <span className="text-amber-400 shrink-0">[Ln {p.line}]</span>
                      <span className="font-bold">{p.category}:</span>
                      <span className="opacity-80 font-sans" dir="rtl">
                        {p.message}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Live Sandboxed Preview Pane */}
        {previewOpen && previewDoc && (
          <div className={`hidden lg:flex w-[32%] min-w-[260px] max-w-[460px] border-l flex-col shrink-0 ${panelBg}`}>
            <div className={`h-9 px-3 border-b flex items-center justify-between text-[11px] font-semibold shrink-0 ${sideBg}`}>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                Live Preview (Sandboxed)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => runProject()}
                  className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                >
                  Reload
                </button>
                <button type="button" onClick={() => setPreviewOpen(false)} className="opacity-60 hover:opacity-100 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <iframe
              key={previewKey}
              ref={iframeRef}
              title="Madar Live Preview"
              sandbox="allow-scripts"
              srcDoc={previewDoc}
              className="flex-1 w-full bg-white border-0"
            />
          </div>
        )}

        {/* Hidden iframe runner when JS runs without visual preview */}
        {(!previewOpen || !previewDoc) && previewDoc && (
          <iframe
            key={previewKey}
            ref={iframeRef}
            title="Madar JS Console Runner"
            sandbox="allow-scripts"
            srcDoc={previewDoc}
            className="hidden"
          />
        )}

        {/* Embedded AI Copilot Panel */}
        {copilotOpen && (
          <aside dir="rtl" className={`hidden xl:flex w-80 border-l flex-col min-h-0 shrink-0 ${sideBg}`}>
            <div className={`h-9 px-3 border-b flex items-center justify-between text-xs font-bold shrink-0 ${barBg}`}>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                مساعد المحرر الذكي
              </span>
              <button type="button" onClick={() => setCopilotOpen(false)} className="opacity-60 hover:opacity-100 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 1-Click Quick Actions */}
            <div className="p-2 border-b border-inherit grid grid-cols-2 gap-1.5 text-[11px]">
              {[
                ["اشرح الملف", "اشرح هذا الكود خطوة بخطوة بالعربية المبسطة."],
                ["فحص ثغرات", "افحص هذا الملف أمنياً وحدد أي ثغرات أو أخطاء وأعطني النسخة الآمنة."],
                ["تحسين الأداء", "حسّن تنظيم وأداء هذا الكود وأعد كتابته بنظافة."],
                ["إضافة توثيق", "أضف تعليقات وتوثيقاً واضحاً ومختصراً لهذا الكود."],
              ].map(([label, prompt]) => (
                <button
                  key={label}
                  type="button"
                  disabled={copilotLoading || !activeFile}
                  onClick={() => void askCopilot(prompt)}
                  className={`py-1.5 px-2 rounded border text-center transition-colors disabled:opacity-40 cursor-pointer ${
                    isDark ? "border-[#3c3c3c] bg-[#1e1e1e] hover:border-sky-500" : "border-slate-300 bg-white hover:border-blue-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
              {copilotMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl p-2.5 ${
                    msg.role === "user"
                      ? "bg-blue-700 text-white mr-4"
                      : isDark
                        ? "bg-[#1e1e1e] border border-[#3c3c3c] text-slate-200 ml-2"
                        : "bg-white border border-slate-200 text-slate-800 ml-2"
                  }`}
                >
                  {msg.role === "user" ? (
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  ) : msg.text ? (
                    <SafeMarkdown
                      text={msg.text}
                      openInEditorLabel="طبّق في الملف"
                      onOpenInEditor={(code) => {
                        updateActiveContent(code);
                        flashNotice(`تم تطبيق كود AI على ${activeFile?.path}`);
                      }}
                    />
                  ) : (
                    <div className="flex items-center gap-2 opacity-70">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                      <span>يكتب الإجابة...</span>
                    </div>
                  )}
                </div>
              ))}
              <div ref={copilotEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askCopilot(copilotInput);
              }}
              className="p-2.5 border-t border-inherit space-y-2"
            >
              <textarea
                rows={2}
                value={copilotInput}
                onChange={(e) => setCopilotInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void askCopilot(copilotInput);
                  }
                }}
                placeholder={`اسأل عن ${activeFile?.path || "الكود"}...`}
                className={`w-full resize-none rounded-lg px-2.5 py-1.5 text-xs border outline-none ${
                  isDark ? "bg-[#1e1e1e] border-[#3c3c3c] text-white focus:border-sky-500" : "bg-white border-slate-300 focus:border-blue-600"
                }`}
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] opacity-60 truncate">مرتبط بـ {activeFile?.path}</span>
                {copilotLoading ? (
                  <button
                    type="button"
                    onClick={() => copilotAbortRef.current?.abort()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>إيقاف</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!copilotInput.trim()}
                    className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    إرسال
                  </button>
                )}
              </div>
            </form>
          </aside>
        )}
      </div>

      {/* Iconic VS Code Bottom Status Bar */}
      <footer className="h-6 px-3 bg-[#007acc] text-white text-[11px] font-mono flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-bold truncate">main*</span>
          <button
            type="button"
            onClick={() => {
              setActivityPanel("problems");
              setSidebarOpen(true);
            }}
            className="inline-flex items-center gap-1 hover:bg-white/15 px-1.5 rounded cursor-pointer"
          >
            <AlertTriangle className="w-3 h-3" />
            <span>{allProblems.length}</span>
          </button>
          {statusNotice && <span className="truncate font-sans text-sky-100">{statusNotice}</span>}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span>
            Ln {cursor.line}, Col {cursor.col}
            {cursor.selected > 0 ? ` (${cursor.selected} sel)` : ""}
          </span>
          <span className="hidden sm:inline">Spaces: {tabSize}</span>
          <span className="hidden sm:inline">UTF-8</span>
          <span>{activeLang.label}</span>
        </div>
      </footer>

      {/* Command Palette Overlay */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-24 px-4"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-xl border shadow-2xl overflow-hidden ${
              isDark ? "bg-[#252526] border-[#454545] text-white" : "bg-white border-slate-300 text-slate-900"
            }`}
          >
            <div className="p-2 border-b border-inherit">
              <input
                autoFocus
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Type a file name or command..."
                className={`w-full px-3 py-2 text-xs font-mono rounded outline-none ${
                  isDark ? "bg-[#3c3c3c] text-white" : "bg-slate-100 text-slate-900"
                }`}
              />
            </div>
            <div className="max-h-72 overflow-y-auto py-1">
              {paletteItems.length === 0 ? (
                <p className="text-xs opacity-60 text-center py-6">No matching files or commands.</p>
              ) : (
                paletteItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.action}
                    className={`w-full px-3 py-2 text-xs flex items-center justify-between gap-3 cursor-pointer ${hoverBg}`}
                  >
                    <span className="truncate font-mono">{item.label}</span>
                    <span className="text-[10px] opacity-60 shrink-0">{item.kind}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
