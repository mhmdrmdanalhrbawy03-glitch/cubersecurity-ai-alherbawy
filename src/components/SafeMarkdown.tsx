import { useState } from "react";
import { Check, Code2, Copy } from "lucide-react";

interface SafeMarkdownProps {
  text: string;
  onOpenInEditor?: (code: string, lang: string) => void;
  openInEditorLabel?: string;
}

function CodeBlock({
  code,
  lang,
  onOpenInEditor,
  openInEditorLabel = "افتح في المحرر",
}: {
  code: string;
  lang: string;
  onOpenInEditor?: (code: string, lang: string) => void;
  openInEditorLabel?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-800/90 border-b border-slate-700 text-xs text-slate-300">
        <span className="font-mono" dir="ltr">
          {lang || "code"}
        </span>
        <div className="flex items-center gap-3">
          {onOpenInEditor && (
            <button
              type="button"
              onClick={() => onOpenInEditor(code, lang)}
              className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{openInEditorLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-xs text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "تم النسخ" : "نسخ"}</span>
          </button>
        </div>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs leading-relaxed font-mono" dir="ltr">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(line: string) {
  // Safely split inline `code` and **bold** without raw HTML injection
  const tokens = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((token, i) => {
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={i}
          dir="ltr"
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-sky-200 font-mono text-[0.86em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{token}</span>;
  });
}

export function SafeMarkdown({
  text,
  onOpenInEditor,
  openInEditorLabel,
}: SafeMarkdownProps) {
  const parts = text.split(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g);
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < parts.length; i += 3) {
    const prose = parts[i];
    const lang = parts[i + 1];
    const code = parts[i + 2];

    if (prose && prose.trim()) {
      const lines = prose.split(/\r?\n/);
      let listBuffer: string[] = [];

      const flushList = (keyPrefix: string) => {
        if (!listBuffer.length) return;
        elements.push(
          <ul
            key={`${keyPrefix}-list`}
            className="my-2 space-y-1.5 pr-5 list-disc text-slate-700 dark:text-slate-300 leading-relaxed"
          >
            {listBuffer.map((item, idx) => (
              <li key={idx}>{renderInline(item)}</li>
            ))}
          </ul>,
        );
        listBuffer = [];
      };

      lines.forEach((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          flushList(`${i}-${idx}`);
          return;
        }
        if (line.startsWith("### ")) {
          flushList(`${i}-${idx}`);
          elements.push(
            <h4
              key={`${i}-${idx}`}
              className="mt-4 mb-1.5 text-sm font-bold text-slate-900 dark:text-white"
            >
              {renderInline(line.slice(4))}
            </h4>,
          );
          return;
        }
        if (line.startsWith("## ")) {
          flushList(`${i}-${idx}`);
          elements.push(
            <h3
              key={`${i}-${idx}`}
              className="mt-4 mb-2 text-base font-bold text-slate-900 dark:text-white"
            >
              {renderInline(line.slice(3))}
            </h3>,
          );
          return;
        }
        if (line.startsWith("- ") || line.startsWith("* ") || /^\d+\.\s/.test(line)) {
          listBuffer.push(line.replace(/^([-*]|\d+\.)\s+/, ""));
          return;
        }
        flushList(`${i}-${idx}`);
        elements.push(
          <p
            key={`${i}-${idx}`}
            className="my-2 text-slate-700 dark:text-slate-300 leading-relaxed"
          >
            {renderInline(line)}
          </p>,
        );
      });
      flushList(`${i}-end`);
    }

    if (code !== undefined) {
      elements.push(
        <CodeBlock
          key={`code-${i}`}
          code={code.replace(/\n$/, "")}
          lang={lang || ""}
          onOpenInEditor={onOpenInEditor}
          openInEditorLabel={openInEditorLabel}
        />,
      );
    }
  }

  return <div className="text-[15px]">{elements}</div>;
}
