import { useEffect, useRef } from "react";
import { basicSetup } from "codemirror";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { indentWithTab } from "@codemirror/commands";
import { oneDark } from "@codemirror/theme-one-dark";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { python } from "@codemirror/lang-python";
import { json } from "@codemirror/lang-json";
import { sql } from "@codemirror/lang-sql";
import { markdown } from "@codemirror/lang-markdown";
import { php } from "@codemirror/lang-php";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { indentUnit } from "@codemirror/language";

interface CodeMirrorPaneProps {
  value: string;
  language: string;
  theme: "dark" | "light";
  fontSize: number;
  wordWrap: boolean;
  tabSize: 2 | 4;
  jumpToLine?: { line: number; nonce: number } | null;
  onChange: (nextValue: string) => void;
  onCursorChange?: (pos: { line: number; col: number; selected: number }) => void;
}

function getLangExtension(lang: string) {
  switch (lang) {
    case "javascript":
      return javascript();
    case "jsx":
      return javascript({ jsx: true });
    case "typescript":
      return javascript({ typescript: true });
    case "tsx":
      return javascript({ jsx: true, typescript: true });
    case "html":
      return html();
    case "css":
      return css();
    case "python":
      return python();
    case "json":
      return json();
    case "sql":
      return sql();
    case "markdown":
      return markdown();
    case "php":
      return php();
    case "java":
      return java();
    case "cpp":
      return cpp();
    default:
      return [];
  }
}

export function CodeMirrorPane({
  value,
  language,
  theme,
  fontSize,
  wordWrap,
  tabSize,
  jumpToLine,
  onChange,
  onCursorChange,
}: CodeMirrorPaneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const ignoreExternalRef = useRef(false);

  const langComp = useRef(new Compartment());
  const themeComp = useRef(new Compartment());
  const styleComp = useRef(new Compartment());
  const wrapComp = useRef(new Compartment());
  const indentComp = useRef(new Compartment());

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onCursorRef.current = onCursorChange;
  }, [onCursorChange]);

  const makeStyleTheme = (size: number, mode: "dark" | "light") =>
    EditorView.theme(
      {
        "&": {
          height: "100%",
          fontSize: `${size}px`,
          backgroundColor: mode === "dark" ? "#1e1e1e" : "#ffffff",
          color: mode === "dark" ? "#d4d4d4" : "#1e293b",
          direction: "ltr",
        },
        ".cm-scroller": {
          fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
          lineHeight: "1.6",
          overflow: "auto",
        },
        ".cm-content": {
          padding: "12px 0",
        },
        ".cm-gutters": {
          backgroundColor: mode === "dark" ? "#1e1e1e" : "#f8fafc",
          color: mode === "dark" ? "#858585" : "#94a3b8",
          borderRight: mode === "dark" ? "1px solid #2d2d2d" : "1px solid #e2e8f0",
        },
        ".cm-activeLineGutter": {
          backgroundColor: mode === "dark" ? "#282828" : "#eff6ff",
          color: mode === "dark" ? "#ffffff" : "#1d4ed8",
        },
        ".cm-activeLine": {
          backgroundColor: mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(37,99,235,0.05)",
        },
        ".cm-selectionBackground, ::selection": {
          backgroundColor: mode === "dark" ? "#264f78 !important" : "#bfdbfe !important",
        },
        ".cm-focused": {
          outline: "none",
        },
      },
      { dark: mode === "dark" },
    );

  // Mount CodeMirror once
  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        keymap.of([indentWithTab]),
        langComp.current.of(getLangExtension(language)),
        themeComp.current.of(theme === "dark" ? oneDark : []),
        styleComp.current.of(makeStyleTheme(fontSize, theme)),
        wrapComp.current.of(wordWrap ? EditorView.lineWrapping : []),
        indentComp.current.of(indentUnit.of(" ".repeat(tabSize))),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            ignoreExternalRef.current = true;
            onChangeRef.current(update.state.doc.toString());
            ignoreExternalRef.current = false;
          }
          if (update.selectionSet || update.docChanged) {
            const sel = update.state.selection.main;
            const lineObj = update.state.doc.lineAt(sel.head);
            onCursorRef.current?.({
              line: lineObj.number,
              col: sel.head - lineObj.from + 1,
              selected: Math.abs(sel.to - sel.from),
            });
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reconfigure dynamic options
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: langComp.current.reconfigure(getLangExtension(language)),
    });
  }, [language]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: [
        themeComp.current.reconfigure(theme === "dark" ? oneDark : []),
        styleComp.current.reconfigure(makeStyleTheme(fontSize, theme)),
      ],
    });
  }, [theme, fontSize]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: wrapComp.current.reconfigure(wordWrap ? EditorView.lineWrapping : []),
    });
  }, [wordWrap]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: indentComp.current.reconfigure(indentUnit.of(" ".repeat(tabSize))),
    });
  }, [tabSize]);

  // Sync external document changes (switching tab, loading template, applying AI code)
  useEffect(() => {
    const view = viewRef.current;
    if (!view || ignoreExternalRef.current) return;
    const currentDoc = view.state.doc.toString();
    if (value !== currentDoc) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: value },
      });
    }
  }, [value]);

  // Jump to line when clicking a problem/search match
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !jumpToLine) return;
    const targetLine = Math.max(1, Math.min(view.state.doc.lines, jumpToLine.line));
    const lineInfo = view.state.doc.line(targetLine);
    view.dispatch({
      selection: { anchor: lineInfo.from },
      effects: EditorView.scrollIntoView(lineInfo.from, { y: "center" }),
    });
    view.focus();
  }, [jumpToLine]);

  return <div ref={hostRef} dir="ltr" className="h-full w-full overflow-hidden" />;
}
