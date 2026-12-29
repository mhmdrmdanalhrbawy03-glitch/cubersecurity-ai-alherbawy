import { useMemo, useState } from "react";
import { Check, Copy, Download, Play, Sparkles } from "lucide-react";

interface WebBuilderGuideProps {
  onAskAi: (prompt: string) => void;
  initialHtml?: string;
  initialCss?: string;
  initialJs?: string;
}

const WEB_STEPS = [
  {
    num: "01",
    title: "التخطيط وتحديد هدف الموقع",
    detail: "حدد الصفحات المطلوبة (الرئيسية، الخدمات، تواصل معنا)، ارسم مخططاً سريعاً على الورق، وحدد الجمهور المستهدف واللغة (RTL للعربية).",
  },
  {
    num: "02",
    title: "بناء الهيكل عبر HTML5 الدلالي",
    detail: "استخدم header وnav وmain وsection وfooter لتنظيم المحتوى بوضوح. أضف lang=\"ar\" dir=\"rtl\" ووسوم meta title/description لمحركات البحث.",
  },
  {
    num: "03",
    title: "التصميم المتجاوب بـ CSS3",
    detail: "استخدم Flexbox لترتيب الأشرطة والأزرار وCSS Grid للبطاقات والأقسام. اختبر الموقع على عرض الجوال قبل النشر.",
  },
  {
    num: "04",
    title: "إضافة التفاعلية بـ JavaScript",
    detail: "فعّل الأزرار والنماذج والفلاتر والتخزين المحلي باستخدام addEventListener وfetch للتواصل مع الـ API.",
  },
  {
    num: "05",
    title: "تطوير الخادم وقاعدة البيانات والأمان",
    detail: "للأنظمة الديناميكية: اربط الموقع بـ Node.js/Express أو Python/FastAPI وقاعدة بيانات (Firestore أو PostgreSQL) مع التحقق من المدخلات وتشفير الجلسات.",
  },
  {
    num: "06",
    title: "تحسين السرعة وSEO وإمكانية الوصول",
    detail: "اضغط الصور، أضف نصوص alt وصفية، اختبر تباين الألوان، وأضف رؤوس الأمان (HSTS, CSP, nosniff).",
  },
  {
    num: "07",
    title: "الرفع والنشر على الإنترنت (Deploy)",
    detail: "ارفع الكود على GitHub ثم انشره عبر استضافة موثوقة تدعم HTTPS تلقائياً واربطه باسم نطاق مخصص (Domain).",
  },
];

interface Template {
  id: string;
  label: string;
  html: string;
  css: string;
  js: string;
}

const TEMPLATES: Template[] = [
  {
    id: "landing",
    label: "صفحة هبوط عربية",
    html: `<header class="hero">
  <h1>مرحباً بك في مشروعي الجديد</h1>
  <p>صفحة ويب عربية متجاوبة مبنية بـ HTML و CSS و JavaScript.</p>
  <button id="ctaBtn">احجز تجربتك المجانية</button>
  <p id="msg" class="msg"></p>
</header>

<section class="features">
  <div class="card">
    <h3>سريع وخفيف</h3>
    <p>تصميم نظيف يعمل فوراً على جميع الأجهزة.</p>
  </div>
  <div class="card">
    <h3>آمن وموثوق</h3>
    <p>مبني وفق أفضل ممارسات أمان الويب الحديثة.</p>
  </div>
  <div class="card">
    <h3>دعم عربي كامل</h3>
    <p>اتجاه RTL واضح وخطوط مقروءة ومريحة للعين.</p>
  </div>
</section>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: "IBM Plex Sans Arabic", system-ui, sans-serif;
  background: #f8fafc;
  color: #0f172a;
  line-height: 1.6;
  padding: 24px;
}
.hero {
  background: #0f172a;
  color: #fff;
  padding: 40px 24px;
  border-radius: 16px;
  text-align: center;
}
.hero h1 { font-size: 1.8rem; margin-bottom: 10px; }
.hero p { color: #cbd5e1; margin-bottom: 20px; }
button {
  background: #2563eb;
  color: #fff;
  border: none;
  padding: 12px 24px;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}
button:hover { background: #1d4ed8; }
.msg { margin-top: 12px; color: #34d399; font-size: 0.9rem; }
.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-top: 20px;
}
.card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
}
.card h3 { margin-bottom: 6px; font-size: 1rem; }
.card p { font-size: 0.85rem; color: #475569; }`,
    js: `const btn = document.getElementById("ctaBtn");
const msg = document.getElementById("msg");
let count = 0;

btn.addEventListener("click", () => {
  count++;
  msg.textContent = "تم تسجيل ضغطتك بنجاح! عدد المحاولات: " + count;
});`,
  },
  {
    id: "profile",
    label: "بطاقة شخصية",
    html: `<main class="card">
  <div class="avatar">م</div>
  <h1>محمد علي</h1>
  <p class="role">مطوّر ويب متكامل · مهتم بالأمن السيبراني</p>
  <p class="bio">أبني تطبيقات ويب سريعة وآمنة باستخدام TypeScript وReact وPython.</p>
  <button id="contactBtn">أرسل تحية</button>
  <p id="status"></p>
</main>`,
    css: `body {
  font-family: system-ui, sans-serif;
  background: #eef2ff;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 20px;
}
.card {
  background: #fff;
  padding: 32px;
  border-radius: 20px;
  max-width: 380px;
  width: 100%;
  text-align: center;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
}
.avatar {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: #1d4ed8;
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 1.8rem;
  font-weight: bold;
  margin: 0 auto 14px;
}
h1 { margin: 0 0 6px; color: #0f172a; }
.role { color: #2563eb; font-size: 0.9rem; margin: 0 0 12px; font-weight: 600; }
.bio { color: #475569; font-size: 0.9rem; line-height: 1.6; }
button {
  margin-top: 16px;
  background: #0f172a;
  color: #fff;
  border: none;
  padding: 10px 22px;
  border-radius: 10px;
  cursor: pointer;
}
#status { margin-top: 12px; color: #059669; font-size: 0.85rem; }`,
    js: `document.getElementById("contactBtn").addEventListener("click", () => {
  document.getElementById("status").textContent = "شكراً لتواصلك! تم استلام التحية.";
});`,
  },
  {
    id: "todo",
    label: "قائمة مهام تفاعلية",
    html: `<main class="app">
  <h2>مهام اليوم</h2>
  <form id="todoForm" class="row">
    <input id="todoInput" placeholder="اكتب مهمة جديدة..." required />
    <button type="submit">إضافة</button>
  </form>
  <ul id="todoList"></ul>
</main>`,
    css: `body {
  font-family: system-ui, sans-serif;
  background: #f1f5f9;
  margin: 0;
  padding: 24px;
}
.app {
  max-width: 460px;
  margin: 0 auto;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
}
h2 { margin: 0 0 16px; color: #0f172a; }
.row { display: flex; gap: 8px; }
input {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.95rem;
}
button {
  background: #1d4ed8;
  color: #fff;
  border: none;
  padding: 10px 18px;
  border-radius: 8px;
  cursor: pointer;
}
ul { list-style: none; padding: 0; margin: 16px 0 0; }
li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid #e2e8f0;
  font-size: 0.95rem;
}
li.done span { text-decoration: line-through; color: #94a3b8; }`,
    js: `const form = document.getElementById("todoForm");
const input = document.getElementById("todoInput");
const list = document.getElementById("todoList");

function addTask(text) {
  const li = document.createElement("li");
  const span = document.createElement("span");
  span.textContent = text;
  span.style.cursor = "pointer";
  span.onclick = () => li.classList.toggle("done");
  const del = document.createElement("button");
  del.textContent = "حذف";
  del.style.background = "#dc2626";
  del.style.padding = "4px 10px";
  del.style.fontSize = "0.75rem";
  del.onclick = () => li.remove();
  li.append(span, del);
  list.appendChild(li);
}

addTask("تعلّم أساسيات HTML5 و CSS3");
addTask("تجربة أول كود JavaScript");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!input.value.trim()) return;
  addTask(input.value.trim());
  input.value = "";
});`,
  },
];

export function WebBuilderGuide({
  onAskAi,
  initialHtml,
  initialCss,
  initialJs,
}: WebBuilderGuideProps) {
  const [activeTab, setActiveTab] = useState<"html" | "css" | "js">("html");
  const [html, setHtml] = useState(initialHtml ?? TEMPLATES[0].html);
  const [css, setCss] = useState(initialCss ?? TEMPLATES[0].css);
  const [js, setJs] = useState(initialJs ?? TEMPLATES[0].js);
  const [copied, setCopied] = useState(false);

  const fullDocument = useMemo(
    () => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>معاينة مشروعي</title>
  <style>
${css}
  </style>
</head>
<body>
${html}
  <script>
${js}
  <\/script>
</body>
</html>`,
    [html, css, js],
  );

  const applyTemplate = (t: Template) => {
    setHtml(t.html);
    setCss(t.css);
    setJs(t.js);
  };

  const handleCopyFull = async () => {
    try {
      await navigator.clipboard.writeText(fullDocument);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const blob = new Blob([fullDocument], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            من الفكرة حتى النشر · معمل تفاعلي مباشر
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            كيفية إنشاء موقع ويب من الصفر
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            اكتب كود HTML وCSS وJavaScript هنا وشاهد النتيجة فوراً أمامك، ثم نزّل الملف كصفحة <span className="font-mono">index.html</span> جاهزة للنشر!
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onAskAi("ساعدني في تصميم وبناء موقع ويب احترافي خطوة بخطوة. أعطني هيكل الملفات والكود الكامل.")
          }
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>اطلب تصميم موقع من المساعد الذكي</span>
        </button>
      </div>

      {/* Live Web Playground */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">قوالب جاهزة:</span>
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => applyTemplate(t)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-600 cursor-pointer"
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyFull}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "تم النسخ" : "نسخ الملف الكامل"}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل index.html</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* Code Editor Pane */}
          <div className="rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-950 flex flex-col min-h-[460px]">
            <div className="flex items-center gap-1 p-2 bg-slate-900 border-b border-slate-800">
              {(
                [
                  ["html", "HTML"],
                  ["css", "CSS"],
                  ["js", "JavaScript"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`px-3.5 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                    activeTab === id
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:text-white hover:bg-slate-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <textarea
              dir="ltr"
              spellCheck={false}
              value={activeTab === "html" ? html : activeTab === "css" ? css : js}
              onChange={(e) => {
                if (activeTab === "html") setHtml(e.target.value);
                else if (activeTab === "css") setCss(e.target.value);
                else setJs(e.target.value);
              }}
              className="flex-1 w-full p-4 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed resize-none focus:outline-none"
            />
          </div>

          {/* Live Sandboxed Preview Pane */}
          <div className="rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-white flex flex-col min-h-[460px]">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Play className="w-3.5 h-3.5 text-emerald-600" />
                معاينة حية ومعزولة
              </span>
              <span className="font-mono text-[11px] text-slate-400" dir="ltr">
                index.html
              </span>
            </div>
            <iframe
              title="معاينة صفحة الويب"
              sandbox="allow-scripts"
              srcDoc={fullDocument}
              className="w-full flex-1 bg-white border-0"
            />
          </div>
        </div>
      </div>

      {/* 7-Step Web Creation Roadmap */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-10 space-y-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">خارطة الطريق</p>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            7 مراحل لبناء أي موقع ويب احترافي
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {WEB_STEPS.map((s) => (
            <div
              key={s.num}
              className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <span className="text-xs font-mono font-bold text-blue-700 dark:text-sky-400 tabular-nums">
                {s.num}
              </span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{s.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
