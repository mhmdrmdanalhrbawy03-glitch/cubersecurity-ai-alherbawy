export interface IdeFile {
  id: string;
  path: string; // e.g. "src/app.js" or "index.html"
  content: string;
}

export interface IdeTemplate {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  entryHtml?: string;
  entryJs?: string;
  files: Array<{ path: string; content: string }>;
}

export const IDE_TEMPLATES: IdeTemplate[] = [
  {
    id: "web-rtl",
    name: "موقع ويب عربي متكامل",
    subtitle: "HTML + CSS + JS مع معاينة حية وConsole",
    badge: "Web Live",
    entryHtml: "index.html",
    files: [
      {
        path: "index.html",
        content: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>مشروع مدار التجريبي</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="card">
    <span class="tag">مدار Studio</span>
    <h1>مرحباً بك في محرر الأكواد المباشر</h1>
    <p>عدّل ملفات HTML وCSS وJavaScript من الشريط الجانبي وشاهد النتيجة فوراً.</p>

    <div class="controls">
      <input id="taskInput" type="text" placeholder="أضف مهمة أو فكرة برمجية..." />
      <button id="addBtn">إضافة</button>
    </div>

    <ul id="taskList"></ul>
    <p class="hint">عدد المهام: <strong id="counter">0</strong></p>
  </main>

  <script src="app.js"></script>
</body>
</html>`,
      },
      {
        path: "styles.css",
        content: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  color: #f8fafc;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
}

.card {
  width: 100%;
  max-width: 520px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid #334155;
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
}

.tag {
  display: inline-block;
  font-size: 12px;
  color: #38bdf8;
  margin-bottom: 10px;
  font-weight: 600;
}

h1 {
  font-size: 24px;
  margin-bottom: 10px;
}

p {
  color: #cbd5e1;
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 18px;
}

.controls {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

input {
  flex: 1;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid #475569;
  background: #020617;
  color: #fff;
  outline: none;
}

input:focus {
  border-color: #38bdf8;
}

button {
  padding: 10px 18px;
  border: none;
  border-radius: 10px;
  background: #2563eb;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}

button:hover {
  background: #1d4ed8;
}

ul {
  list-style: none;
  display: grid;
  gap: 8px;
  margin-bottom: 14px;
}

li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #1e293b;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 14px;
}

li button {
  padding: 4px 10px;
  background: #ef4444;
  font-size: 12px;
}

.hint {
  margin: 0;
  font-size: 13px;
  color: #94a3b8;
}`,
      },
      {
        path: "app.js",
        content: `const input = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const list = document.getElementById("taskList");
const counter = document.getElementById("counter");

const tasks = [
  "تعلّم أساسيات HTML وCSS",
  "فحص أمان الروابط وكلمات المرور",
];

function render() {
  list.textContent = "";
  tasks.forEach((task, index) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = task;

    const del = document.createElement("button");
    del.textContent = "حذف";
    del.addEventListener("click", () => {
      tasks.splice(index, 1);
      render();
    });

    li.append(span, del);
    list.appendChild(li);
  });
  counter.textContent = String(tasks.length);
  console.log("تم تحديث القائمة — العدد:", tasks.length);
}

addBtn.addEventListener("click", () => {
  const value = input.value.trim();
  if (!value) return;
  tasks.push(value);
  input.value = "";
  render();
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addBtn.click();
});

render();`,
      },
    ],
  },
  {
    id: "js-algorithms",
    name: "خوارزميات JavaScript",
    subtitle: "تشغيل مباشر في Console مع أمثلة عملية",
    badge: "JS Runner",
    entryJs: "main.js",
    files: [
      {
        path: "main.js",
        content: `// تشغيل مباشر في وحدة التحكم بالأسفل
function checkPasswordEntropy(password) {
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/\\d/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 32;
  const entropy = pool ? password.length * Math.log2(pool) : 0;
  return Number(entropy.toFixed(1));
}

function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}

const samplePasswords = ["123456", "HelloWorld", "Orbit#2026!Vault"];
console.log("=== اختبار قوة كلمات المرور ===");
for (const pw of samplePasswords) {
  console.log(pw, "->", checkPasswordEntropy(pw), "bits");
}

const nums = [3, 8, 12, 19, 25, 42, 77];
console.log("=== البحث الثنائي ===");
console.log("موقع الرقم 25:", binarySearch(nums, 25));`,
      },
      {
        path: "README.md",
        content: `# مختبر خوارزميات JavaScript

اضغط على زر **تشغيل** في الأعلى لتشغيل \`main.js\` ورؤية النتائج مباشرة في لوحة **الطرفية (Console)**.`,
      },
    ],
  },
  {
    id: "secure-express",
    name: "خادم Express.js آمن",
    subtitle: "نموذج API مع فحص الثغرات والمدخلات",
    badge: "Node.js",
    files: [
      {
        path: "server.js",
        content: `import express from "express";
import crypto from "node:crypto";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "64kb" }));

// ترويسات حماية أساسية
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// مثال تجريبي: مقارنة آمنة ضد Timing Attacks
function safeCompare(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

app.post("/api/echo", (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 60) : "";
  if (!name) {
    res.status(400).json({ error: "الاسم مطلوب" });
    return;
  }
  res.json({ message: \`مرحباً \${name}\`, safe: safeCompare("ok", "ok") });
});

app.listen(3000, () => console.log("Secure API listening on :3000"));`,
      },
      {
        path: ".env.example",
        content: `# لا ترفع ملف .env الحقيقي إلى Git أبداً
PORT=3000
SESSION_SECRET=
DATABASE_URL=`,
      },
    ],
  },
  {
    id: "python-starter",
    name: "مشروع Python عملي",
    subtitle: "تحليل بيانات وفحص أمان بسيط",
    badge: "Python",
    files: [
      {
        path: "analyzer.py",
        content: `import re
from collections import Counter

SAMPLE_LOGS = [
    "192.168.1.10 - GET /index.html 200",
    "45.33.12.9 - POST /login 401",
    "45.33.12.9 - POST /login 401",
    "45.33.12.9 - POST /login 401",
    "10.0.0.5 - GET /admin?id=' OR 1=1-- 403",
]

def analyze_logs(lines: list[str]) -> dict:
    failed_ips = Counter()
    sqli_hits = []
    for line in lines:
        ip_match = re.match(r"^(\\d+\\.\\d+\\.\\d+\\.\\d+)", line)
        if ip_match and " 401" in line:
            failed_ips[ip_match.group(1)] += 1
        if re.search(r"('|--|UNION\\s+SELECT|OR\\s+1=1)", line, re.IGNORECASE):
            sqli_hits.append(line)
    return {
        "failed_logins": dict(failed_ips),
        "suspicious_requests": sqli_hits,
    }

if __name__ == "__main__":
    print(analyze_logs(SAMPLE_LOGS))`,
      },
    ],
  },
  {
    id: "sql-schema",
    name: "مخطط قاعدة بيانات SQL",
    subtitle: "جداول آمنة مع علاقات وفهارس",
    badge: "SQL",
    files: [
      {
        path: "schema.sql",
        content: `-- مخطط نظام مستخدمين ومهام آمن (PostgreSQL)
CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, -- Argon2id / bcrypt فقط
  role VARCHAR(32) NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tasks (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  is_done BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_user_id ON tasks(user_id);

-- استعلام مُعامل (Parameter Binding) يمنع SQL Injection:
-- SELECT id, title, is_done FROM tasks WHERE user_id = $1 ORDER BY created_at DESC;`,
      },
    ],
  },
];

export function getLanguageFromPath(filePath: string): { id: string; label: string; color: string } {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return { id: "html", label: "HTML", color: "#e34f26" };
  if (lower.endsWith(".css")) return { id: "css", label: "CSS", color: "#264de4" };
  if (lower.endsWith(".tsx")) return { id: "tsx", label: "TSX", color: "#38bdf8" };
  if (lower.endsWith(".ts")) return { id: "typescript", label: "TypeScript", color: "#3178c6" };
  if (lower.endsWith(".jsx")) return { id: "jsx", label: "JSX", color: "#61dafb" };
  if (lower.endsWith(".js") || lower.endsWith(".mjs") || lower.endsWith(".cjs")) return { id: "javascript", label: "JavaScript", color: "#facc15" };
  if (lower.endsWith(".py")) return { id: "python", label: "Python", color: "#3b82f6" };
  if (lower.endsWith(".json")) return { id: "json", label: "JSON", color: "#f59e0b" };
  if (lower.endsWith(".sql")) return { id: "sql", label: "SQL", color: "#ec4899" };
  if (lower.endsWith(".md")) return { id: "markdown", label: "Markdown", color: "#94a3b8" };
  if (lower.endsWith(".php")) return { id: "php", label: "PHP", color: "#818cf8" };
  if (lower.endsWith(".java")) return { id: "java", label: "Java", color: "#f97316" };
  if (lower.endsWith(".c") || lower.endsWith(".cpp") || lower.endsWith(".h") || lower.endsWith(".hpp")) {
    return { id: "cpp", label: "C/C++", color: "#60a5fa" };
  }
  return { id: "text", label: "Plain Text", color: "#94a3b8" };
}

export function extFromAiLang(lang: string): string {
  const l = lang.trim().toLowerCase();
  const map: Record<string, string> = {
    html: "html",
    htm: "html",
    css: "css",
    js: "js",
    javascript: "js",
    ts: "ts",
    typescript: "ts",
    jsx: "jsx",
    tsx: "tsx",
    py: "py",
    python: "py",
    json: "json",
    sql: "sql",
    md: "md",
    markdown: "md",
    php: "php",
    java: "java",
    c: "c",
    cpp: "cpp",
    "c++": "cpp",
    sh: "sh",
    bash: "sh",
  };
  return map[l] || "txt";
}
