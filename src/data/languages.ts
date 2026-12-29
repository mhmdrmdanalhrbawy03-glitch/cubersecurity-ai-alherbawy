export type LanguageCategory =
  | "web"
  | "ai-data"
  | "systems"
  | "mobile"
  | "backend"
  | "database";

export interface ProgrammingLanguage {
  id: string;
  name: string;
  arabicName: string;
  category: LanguageCategory;
  categoryLabel: string;
  level: "مبتدئ" | "متوسط" | "متقدم";
  year: string;
  bestFor: string;
  overview: string;
  roadmapSteps: string[];
  helloCode: string;
  helloLang: string;
  coreConceptTitle: string;
  coreConceptCode: string;
  securityTip: string;
  miniProject: string;
  accentColor: string;
}

export const LANGUAGE_CATEGORIES: Array<{ id: "all" | LanguageCategory; label: string }> = [
  { id: "all", label: "الكل" },
  { id: "web", label: "تطوير الويب" },
  { id: "ai-data", label: "الذكاء والبيانات" },
  { id: "backend", label: "السيرفر والخوادم" },
  { id: "systems", label: "الأنظمة والأداء" },
  { id: "mobile", label: "تطبيقات الجوال" },
  { id: "database", label: "قواعد البيانات" },
];

export const PROGRAMMING_LANGUAGES: ProgrammingLanguage[] = [
  {
    id: "python",
    name: "Python",
    arabicName: "بايثون",
    category: "ai-data",
    categoryLabel: "الذكاء والبيانات",
    level: "مبتدئ",
    year: "1991",
    bestFor: "الذكاء الاصطناعي · تحليل البيانات · الأتمتة · الأمن السيبراني · خوادم الويب",
    overview:
      "أسهل لغة برمجة للبداية وأكثرها انتشاراً في الذكاء الاصطناعي وتعلم الآلة والأمن السيبراني بفضل قراءتها القريبة من الإنجليزية ومكتباتها الضخمة.",
    roadmapSteps: [
      "المتغيرات وأنواع البيانات (str, int, float, bool)",
      "الشروط والحلقات (if, for, while) والقوائم والقواميس",
      "الدوال والملفات ومعالجة الأخطاء (try/except)",
      "البرمجة الكائنية (Classes) والبيئات الافتراضية (venv)",
      "التخصص: Flask/FastAPI للويب أو Pandas/PyTorch للذكاء الاصطناعي",
    ],
    helloCode: `name = "أحمد"
print(f"مرحباً يا {name} في عالم بايثون!")`,
    helloLang: "python",
    coreConceptTitle: "دالة + قائمة + شروط (مثال عملي)",
    coreConceptCode: `def filter_strong_passwords(passwords: list[str]) -> list[str]:
    return [pw for pw in passwords if len(pw) >= 12]

sample = ["123456", "Madar#2026!Secure", "abc", "Cedar-River-89!"]
print(filter_strong_passwords(sample))`,
    securityTip: "تجنب استخدام eval() وpickle.loads() مع بيانات قادمة من المستخدم، واستخدم secrets بدلاً من random للرموز الأمنية.",
    miniProject: "ابنِ برنامجاً يقرأ ملف مصاريف CSV ويحسب إجمالي كل فئة ويصدر تقريراً مرتباً.",
    accentColor: "#2563eb",
  },
  {
    id: "javascript",
    name: "JavaScript",
    arabicName: "جافاسكربت",
    category: "web",
    categoryLabel: "تطوير الويب",
    level: "مبتدئ",
    year: "1995",
    bestFor: "الواجهات التفاعلية · تطبيقات الويب الكاملة (Node.js) · تطبيقات سطح المكتب",
    overview:
      "اللغة الأساسية التي تجعل أي موقع ويب تفاعلياً داخل المتصفح، كما تُستخدم في الخوادم عبر Node.js مما يسمح لك ببناء موقع كامل بلغة واحدة.",
    roadmapSteps: [
      "المتغيرات (let, const) والدوال السهمية والمصفوفات",
      "التعامل مع DOM والأحداث (addEventListener)",
      "البرمجة غير المتزامنة (Promises, async/await, fetch)",
      "وحدات ES Modules وتخزين المتصفح (localStorage)",
      "الانتقال إلى React أو Vue وبناء API عبر Express",
    ],
    helloCode: `const name = "مدار";
console.log(\`أهلاً بك في \${name}!\`);`,
    helloLang: "javascript",
    coreConceptTitle: "جلب بيانات من API بأمان باستخدام async/await",
    coreConceptCode: `async function loadProfile(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("تعذر تحميل البيانات");
  const data = await res.json();
  return data;
}`,
    securityTip: "لا تستخدم innerHTML مع مدخلات المستخدم لتجنب XSS؛ استخدم textContent بدلاً منه دائماً.",
    miniProject: "ابنِ قائمة مهام (To-Do) تحفظ البيانات داخل localStorage وتدعم الفلترة والبحث.",
    accentColor: "#d97706",
  },
  {
    id: "typescript",
    name: "TypeScript",
    arabicName: "تايبسكربت",
    category: "web",
    categoryLabel: "تطوير الويب",
    level: "متوسط",
    year: "2012",
    bestFor: "المشاريع الكبيرة · React وNext.js · خوادم Node.js الموثوقة",
    overview:
      "إضافة احترافية فوق JavaScript تمنحك فحصاً صارماً للأنواع (Types) قبل تشغيل البرنامج، فتمنع عدداً ضخماً من الأخطاء وتجعل الكود أسهل للصيانة.",
    roadmapSteps: [
      "الأنواع الأساسية (string, number, boolean, array)",
      "تعريف الواجهات والأنواع (interface & type)",
      "Union Types وOptional Properties والـ Narrowing",
      "الـ Generics لبناء دوال ومكونات مرنة",
      "الدمج مع React أو Express في وضع strict",
    ],
    helloCode: `function greet(name: string): string {
  return \`مرحباً \${name}\`;
}
console.log(greet("مطور الويب"));`,
    helloLang: "typescript",
    coreConceptTitle: "واجهة بيانات واضحة ودالة موثقة بالأنواع",
    coreConceptCode: `interface Course {
  id: string;
  title: string;
  lessonsCount: number;
  completed?: boolean;
}

function summarize(course: Course): string {
  return \`\${course.title} (\${course.lessonsCount} درس)\`;
}`,
    securityTip: "تذكّر أن أنواع TypeScript تُحذف وقت التشغيل؛ تحقق من بيانات المستخدم والـ API في الخادم أيضاً.",
    miniProject: "حوّل مشروع JavaScript بسيط إلى TypeScript بالكامل مع تفعيل strict mode.",
    accentColor: "#0284c7",
  },
  {
    id: "html",
    name: "HTML5",
    arabicName: "لغة هيكلة الويب",
    category: "web",
    categoryLabel: "تطوير الويب",
    level: "مبتدئ",
    year: "1993",
    bestFor: "الهيكل الأساسي لكل صفحة وموقع ويب على الإنترنت",
    overview:
      "العمود الفقري لأي موقع؛ تحدد العناوين والفقرات والصور والروابط والنماذج بأسلوب دلالي (Semantic) يساعد محركات البحث وقارئات الشاشة.",
    roadmapSteps: [
      "بنية الصفحة الأساسية (doctype, html, head, body)",
      "العناوين والنصوص والقوائم والروابط والصور",
      "الوسوم الدلالية (header, nav, main, section, article, footer)",
      "النماذج والحقول والتحقق المدمج (form, input, label, required)",
      "وسوم SEO وOpen Graph ودعم dir=\"rtl\" للغة العربية",
    ],
    helloCode: `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <title>موقعي الأول</title>
  </head>
  <body>
    <h1>مرحباً بالعالم!</h1>
  </body>
</html>`,
    helloLang: "html",
    coreConceptTitle: "نموذج تواصل دلالي وإمكانية وصول صحيحة",
    coreConceptCode: `<form action="/api/contact" method="post">
  <label for="email">البريد الإلكتروني</label>
  <input id="email" name="email" type="email" required />
  <button type="submit">إرسال الرسالة</button>
</form>`,
    securityTip: "أضف rel=\"noopener noreferrer\" مع الروابط الخارجية target=\"_blank\" ولا تحقن نصوصاً غير موثوقة كـ HTML.",
    miniProject: "أنشئ صفحة سيرة ذاتية عربية متكاملة بوسوم دلالية وصورة وقائمة مهارات ونموذج تواصل.",
    accentColor: "#ea580c",
  },
  {
    id: "css",
    name: "CSS3",
    arabicName: "لغة تصميم الويب",
    category: "web",
    categoryLabel: "تطوير الويب",
    level: "مبتدئ",
    year: "1996",
    bestFor: "الألوان · الخطوط · التخطيطات المتجاوبة · الحركات السلسة",
    overview:
      "اللغة المسؤولة عن المظهر البصري للمواقع وتجاوبها مع الجوال والكمبيوتر باستخدام أدوات قوية مثل Flexbox وCSS Grid والمتغيرات.",
    roadmapSteps: [
      "المحددات والألوان والخطوط ونموذج الصندوق (Box Model)",
      "التخطيط الأفقي والعمودي باستخدام Flexbox",
      "بناء شبكات الصفحات المتكاملة باستخدام CSS Grid",
      "التصميم المتجاوب (Media Queries) ودعم RTL",
      "المتغيرات (:root) والوضع الداكن والانتقالات (transition)",
    ],
    helloCode: `body {
  font-family: "IBM Plex Sans Arabic", sans-serif;
  background: #f8fafc;
  color: #0f172a;
}`,
    helloLang: "css",
    coreConceptTitle: "شبكة بطاقات متجاوبة تلقائياً بدون تعقيد",
    coreConceptCode: `.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.5rem;
}

.card {
  padding: 1.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
}`,
    securityTip: "احرص على تباين ألوان مناسب للقراءة (WCAG) ولا تخفِ رسائل التحذير الأمنية عبر CSS فقط.",
    miniProject: "صمم صفحة هبوط عربية متجاوبة تعمل بسلاسة على الجوال والتابلت والشاشات الكبيرة.",
    accentColor: "#0891b2",
  },
  {
    id: "sql",
    name: "SQL",
    arabicName: "قواعد البيانات",
    category: "database",
    categoryLabel: "قواعد البيانات",
    level: "مبتدئ",
    year: "1974",
    bestFor: "تخزين واسترجاع وتحليل البيانات في PostgreSQL وMySQL وSQLite",
    overview:
      "اللغة المعيارية للتعامل مع قواعد البيانات العلائقية؛ ضرورية لكل مطور ويب ومحلل بيانات ومهندس أمن سيبراني.",
    roadmapSteps: [
      "إنشاء الجداول وأنواع الأعمدة والمفاتيح الأساسية (PRIMARY KEY)",
      "العمليات الأساسية: SELECT, INSERT, UPDATE, DELETE",
      "الترشيح والترتيب والتجميع (WHERE, ORDER BY, GROUP BY)",
      "الربط بين الجداول (INNER JOIN, LEFT JOIN)",
      "الفهارس (Indexes) والمعاملات (Transactions) ومنع حقن SQL",
    ],
    helloCode: `SELECT name, email
FROM users
WHERE active = true
ORDER BY created_at DESC
LIMIT 10;`,
    helloLang: "sql",
    coreConceptTitle: "إنشاء جدول مع قيود علائقية صحيحة",
    coreConceptCode: `CREATE TABLE courses (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  level VARCHAR(30) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`,
    securityTip: "استخدم الاستعلامات المُعاملة دائماً ($1 أو ?) ولا تدمج مدخلات المستخدم داخل نص SQL أبداً.",
    miniProject: "صمم قاعدة بيانات لمتجر إلكتروني تحتوي على المستخدمين والمنتجات والطلبات.",
    accentColor: "#4f46e5",
  },
  {
    id: "c",
    name: "C",
    arabicName: "لغة سي",
    category: "systems",
    categoryLabel: "الأنظمة والأداء",
    level: "متوسط",
    year: "1972",
    bestFor: "أنظمة التشغيل · الأنظمة المدمجة · فهم الذاكرة وأساسيات الأمن السيبراني",
    overview:
      "أم اللغات الحديثة؛ تعلمك كيف يتعامل المعالج والذاكرة مع البرنامج فعلياً، وهي مفتاح فهم الهندسة العكسية وثغرات الذاكرة.",
    roadmapSteps: [
      "المترجم (gcc) والمتغيرات والعمليات الحسابية",
      "الشروط والحلقات والمصفوفات والنصوص",
      "المؤشرات (Pointers) وإدارة الذاكرة (malloc, free)",
      "الهياكل (struct) والتعامل مع الملفات",
      "أدوات التصحيح وكشف أخطاء الذاكرة (Valgrind, AddressSanitizer)",
    ],
    helloCode: `#include <stdio.h>

int main(void) {
    printf("Hello from C!\\n");
    return 0;
}`,
    helloLang: "c",
    coreConceptTitle: "قراءة نص بأمان مع تحديد الحد الأقصى للطول",
    coreConceptCode: `#include <stdio.h>

int main(void) {
    char name[64];
    if (fgets(name, sizeof(name), stdin) != NULL) {
        printf("Welcome: %s", name);
    }
    return 0;
}`,
    securityTip: "تجنب الدوال الخطرة مثل gets() وstrcpy() واستخدم fgets() وsnprintf() لتفادي Buffer Overflow.",
    miniProject: "اكتب آلة حاسبة سريعة عبر سطر الأوامر مع التحقق من القسمة على صفر.",
    accentColor: "#475569",
  },
  {
    id: "cpp",
    name: "C++",
    arabicName: "سي بلس بلس",
    category: "systems",
    categoryLabel: "الأنظمة والأداء",
    level: "متقدم",
    year: "1985",
    bestFor: "محركات الألعاب · البرامج عالية السرعة · البرمجة التنافسية · الروبوتات",
    overview:
      "تجمع بين سرعة لغة C والتحكم بالذاكرة مع البرمجة الكائنية ومكتبة القوالب القياسية (STL) لبناء أسرع التطبيقات والألعاب.",
    roadmapSteps: [
      "أساسيات C++ الحديثة (C++17/20) والمراجع (References)",
      "مكتبة STL: vector, map, unordered_map, set, sort",
      "الكلاسات والوراثة والـ Smart Pointers (unique_ptr)",
      "القوالب (Templates) والتعامل مع الأخطاء",
      "حل مسائل الخوارزميات وبناء تطبيقات عالية الأداء",
    ],
    helloCode: `#include <iostream>
int main() {
    std::cout << "Hello Modern C++!" << std::endl;
    return 0;
}`,
    helloLang: "cpp",
    coreConceptTitle: "استخدام vector وحلقة range-based آمنة",
    coreConceptCode: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> scores = {95, 88, 72, 100};
    int total = 0;
    for (int s : scores) total += s;
    std::cout << "Average: " << (total / scores.size()) << "\\n";
}`,
    securityTip: "اعتمد على std::unique_ptr وstd::string وstd::vector بدلاً من المؤشرات الخام والمصفوفات اليدوية.",
    miniProject: "ابنِ برنامج إدارة طلاب يستخدم vector وملفاً نصياً لحفظ النتائج.",
    accentColor: "#1d4ed8",
  },
  {
    id: "csharp",
    name: "C#",
    arabicName: "سي شارب",
    category: "backend",
    categoryLabel: "السيرفر والخوادم",
    level: "متوسط",
    year: "2000",
    bestFor: "خوادم ASP.NET Core · ألعاب Unity · تطبيقات ويندوز والمؤسسات",
    overview:
      "لغة قوية ومتوازنة من مايكروسوفت تجمع بين الأمان والسرعة وتُستخدم لبناء APIs ضخمة وألعاب ثلاثية الأبعاد.",
    roadmapSteps: [
      "الأنواع والكلاسات والخصائص (Properties) والواجهات",
      "الاستعلام داخل البيانات باستخدام LINQ",
      "البرمجة غير المتزامنة (async/await وTask)",
      "بناء REST API باستخدام ASP.NET Core وEntity Framework",
      "أو بناء أول لعبة 2D/3D عبر محرك Unity",
    ],
    helloCode: `using System;
Console.WriteLine("مرحباً من عالم C# و .NET!");`,
    helloLang: "csharp",
    coreConceptTitle: "ترشيح بيانات باستخدام LINQ",
    coreConceptCode: `var scores = new[] { 45, 78, 92, 61, 88 };
var passed = scores.Where(s => s >= 60).OrderByDescending(s => s);
Console.WriteLine(string.Join(", ", passed));`,
    securityTip: "فعّل Model Validation في ASP.NET Core واستخدم استعلامات LINQ/Parameterized بدلاً من FromSqlRaw المدمج.",
    miniProject: "ابنِ API لإدارة الكتب مع دعم البحث والترتيب عبر ASP.NET Core Minimal APIs.",
    accentColor: "#7c3aed",
  },
  {
    id: "java",
    name: "Java",
    arabicName: "جافا",
    category: "backend",
    categoryLabel: "السيرفر والخوادم",
    level: "متوسط",
    year: "1995",
    bestFor: "الأنظمة البنكية · تطبيقات الشركات (Spring Boot) · الأنظمة الضخمة",
    overview:
      "من أكثر اللغات استقراراً في المؤسسات والبنوك بفضل نظام JVM القوي وإطار Spring Boot لبناء خدمات ويب موثوقة.",
    roadmapSteps: [
      "أساسيات JVM والكلاسات والكائنات والوراثة",
      "مجموعات البيانات (List, Map, Set) وStreams API",
      "معالجة الاستثناءات والـ Generics",
      "بناء REST API باستخدام Spring Boot",
      "الربط مع PostgreSQL والاختبار باستخدام JUnit",
    ],
    helloCode: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from Java!");
    }
}`,
    helloLang: "java",
    coreConceptTitle: "استخدام Stream API لتحليل القوائم",
    coreConceptCode: `import java.util.List;

List<String> langs = List.of("Java", "Python", "Go", "Rust");
langs.stream()
     .filter(l -> l.length() >= 4)
     .forEach(System.out::println);`,
    securityTip: "تجنب فك التسلسل غير الموثوق (ObjectInputStream) وقم بتحديث اعتماديات Maven/Gradle باستمرار.",
    miniProject: "أنشئ نظام حجز مواعيد بسيط باستخدام Spring Boot وقاعدة بيانات SQLite أو PostgreSQL.",
    accentColor: "#dc2626",
  },
  {
    id: "php",
    name: "PHP",
    arabicName: "بي إتش بي",
    category: "backend",
    categoryLabel: "السيرفر والخوادم",
    level: "مبتدئ",
    year: "1995",
    bestFor: "مواقع الويب الديناميكية · إطار Laravel · WordPress",
    overview:
      "تشغّل نسبة كبيرة جداً من مواقع الإنترنت، وتطورت بشكل هائل في الإصدارات الحديثة (PHP 8+) مع إطار العمل الأنيق Laravel.",
    roadmapSteps: [
      "المتغيرات والمصفوفات والدوال والتعامل مع نماذج POST/GET",
      "الاتصال بقاعدة البيانات باستخدام PDO Prepared Statements",
      "إدارة الجلسات وكلمات المرور (password_hash / password_verify)",
      "تعلم البرمجة الكائنية وComposer",
      "بناء تطبيق متكامل بإطار Laravel",
    ],
    helloCode: `<?php
$name = "مطور ويب";
echo "أهلاً بك يا $name في PHP!";`,
    helloLang: "php",
    coreConceptTitle: "استعلام PDO آمن وتجزئة كلمة مرور",
    coreConceptCode: `<?php
$stmt = $pdo->prepare("SELECT id, name FROM users WHERE email = :email");
$stmt->execute(['email' => $email]);
$user = $stmt->fetch();

$hash = password_hash($plainPassword, PASSWORD_ARGON2ID);`,
    securityTip: "استخدم htmlspecialchars() عند عرض النصوص في HTML، واستخدم password_hash() دائماً لكلمات المرور.",
    miniProject: "ابنِ مدونة بسيطة مع إضافة المقالات وحماية تسجيل الدخول بجلسات آمنة.",
    accentColor: "#6366f1",
  },
  {
    id: "go",
    name: "Go",
    arabicName: "جو لانج",
    category: "backend",
    categoryLabel: "السيرفر والخوادم",
    level: "متوسط",
    year: "2009",
    bestFor: "الخدمات السحابية · Microservices · أدوات CLI · Docker وKubernetes",
    overview:
      "لغة من جوجل تتميز بالبساطة وسرعة التنفيذ العالية ودعم مدمج ومذهل للتزامن (Goroutines)، ومحبوبة جداً في البنية التحتية والأمن.",
    roadmapSteps: [
      "الحزم والأنواع والدوال والمصفوفات والشرائح (Slices)",
      "الـ Structs والـ Interfaces ومعالجة الأخطاء الصريحة",
      "التزامن عبر Goroutines وChannels",
      "بناء خادم HTTP سريع باستخدام net/http",
      "تجميع البرنامج في ملف ثنائي واحد خفيف للنشر",
    ],
    helloCode: `package main
import "fmt"

func main() {
    fmt.Println("Hello from Go!")
}`,
    helloLang: "go",
    coreConceptTitle: "خادم ويب سريع في بضعة أسطر",
    coreConceptCode: `package main
import (
    "fmt"
    "net/http"
)

func main() {
    http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
        fmt.Fprintln(w, "ok")
    })
    http.ListenAndServe(":8080", nil)
}`,
    securityTip: "استخدم html/template بدلاً من text/template لمخرجات الويب، واضبط ReadHeaderTimeout في خادم HTTP.",
    miniProject: "ابنِ أداة CLI تفحص حالة استجابة قائمة من الروابط بالتوازي عبر Goroutines.",
    accentColor: "#06b6d4",
  },
  {
    id: "rust",
    name: "Rust",
    arabicName: "رست",
    category: "systems",
    categoryLabel: "الأنظمة والأداء",
    level: "متقدم",
    year: "2015",
    bestFor: "برمجيات الأنظمة الآمنة · المتصفحات · أدوات الأمن · WebAssembly",
    overview:
      "تمنحك أداء C وC++ لكنها تمنع أغلب ثغرات الذاكرة (Use-After-Free وBuffer Overflow) وقت التجميع عبر نظام الملكية (Ownership).",
    roadmapSteps: [
      "نظام الملكية والاستعارة (Ownership & Borrowing)",
      "الـ Structs والـ Enums ومطابقة الأنماط (match)",
      "التعامل الآمن مع Option وResult بدون قيم null",
      "الـ Traits والـ Generics وCargo",
      "بناء APIs عالية الأمان باستخدام Axum أو Actix",
    ],
    helloCode: `fn main() {
    println!("Hello from Rust!");
}`,
    helloLang: "rust",
    coreConceptTitle: "معالجة القيم الاختيارية بأمان مع Option",
    coreConceptCode: `fn find_port(env_val: Option<&str>) -> u16 {
    match env_val.and_then(|v| v.parse::<u16>().ok()) {
        Some(port) => port,
        None => 3000,
    }
}`,
    securityTip: "تجنب كتل unsafe إلا عند الضرورة القصوى وبعد مراجعة دقيقة؛ فهي تتخطى ضمانات Rust للذاكرة.",
    miniProject: "اكتب أداة تحسب بصمة SHA-256 لملف محلي باستخدام Cargo.",
    accentColor: "#b45309",
  },
  {
    id: "kotlin",
    name: "Kotlin",
    arabicName: "كوتلن",
    category: "mobile",
    categoryLabel: "تطبيقات الجوال",
    level: "متوسط",
    year: "2011",
    bestFor: "تطبيقات أندرويد الرسمية (Jetpack Compose) · Kotlin Multiplatform",
    overview:
      "اللغة الرسمية المفضلة من جوجل لتطوير تطبيقات أندرويد؛ حديثة ومختصرة وتحميك من أخطاء NullPointerException.",
    roadmapSteps: [
      "val وvar والـ Null Safety (? و?:)",
      "الدوال الإضافية والـ Data Classes",
      "الـ Coroutines للعمليات غير المتزامنة",
      "بناء واجهات الجوال باستخدام Jetpack Compose",
      "استدعاء API وحفظ البيانات محلياً بـ Room",
    ],
    helloCode: `fun main() {
    val platform = "مدار"
    println("مرحباً بك في تطبيق $platform على أندرويد!")
}`,
    helloLang: "kotlin",
    coreConceptTitle: "Data Class مع حماية كاملة ضد null",
    coreConceptCode: `data class Task(val id: Int, val title: String, val done: Boolean = false)

fun formatUser(name: String?): String {
    return name?.trim()?.ifEmpty { "زائر" } ?: "زائر"
}`,
    securityTip: "خزّن الرموز الحساسة في Android Keystore المشفّر وليس داخل SharedPreferences النصية.",
    miniProject: "صمم تطبيق ملاحظات أندرويد بسيط باستخدام Jetpack Compose.",
    accentColor: "#9333ea",
  },
  {
    id: "swift",
    name: "Swift",
    arabicName: "سويفت",
    category: "mobile",
    categoryLabel: "تطبيقات الجوال",
    level: "متوسط",
    year: "2014",
    bestFor: "تطبيقات iPhone وiPad وMac وApple Watch (SwiftUI)",
    overview:
      "لغة آبل الحديثة السريعة والآمنة لبناء تطبيقات عالية الجودة على جميع أجهزة Apple بأسلوب واضح وسهل القراءة.",
    roadmapSteps: [
      "let وvar والـ Optionals والـ Structs",
      "الـ Closures والبروتوكولات (Protocols)",
      "البرمجة المتزامنة (async/await)",
      "تصميم الواجهات باستخدام SwiftUI",
      "استخدام URLSession وKeychain للتخزين الآمن",
    ],
    helloCode: `let appName = "Madar"
print("Hello from \\(appName) on iOS!")`,
    helloLang: "swift",
    coreConceptTitle: "بنية بيانات ومكون SwiftUI سريع",
    coreConceptCode: `import SwiftUI

struct WelcomeView: View {
    let name: String
    var body: some View {
        Text("أهلاً يا \\(name)")
            .font(.headline)
            .padding()
    }
}`,
    securityTip: "استخدم Keychain لحفظ كلمات المرور والتوكنات على iOS بدلاً من UserDefaults.",
    miniProject: "ابنِ تطبيق عداد أذكار أو مؤقت تركيز (Pomodoro) باستخدام SwiftUI.",
    accentColor: "#f97316",
  },
  {
    id: "dart",
    name: "Dart / Flutter",
    arabicName: "دارت وفلاتر",
    category: "mobile",
    categoryLabel: "تطبيقات الجوال",
    level: "مبتدئ",
    year: "2011",
    bestFor: "بناء تطبيق واحد يعمل على Android وiOS والويب وسطح المكتب",
    overview:
      "تستخدم مع إطار Flutter من جوجل لبناء تطبيقات جوال سريعة وجميلة بكود واحد فقط مع معاينة فورية (Hot Reload).",
    roadmapSteps: [
      "أساسيات Dart والـ Null Safety والكلاسات",
      "التعامل مع Future وasync/await",
      "فهم الـ Widgets والتخطيط (Row, Column, Stack, ListView)",
      "إدارة الحالة والتنقل بين الشاشات",
      "الربط بـ REST API أو Firebase ونشر التطبيق",
    ],
    helloCode: `void main() {
  print('مرحباً بك في Dart و Flutter!');
}`,
    helloLang: "dart",
    coreConceptTitle: "دالة غير متزامنة وWidget بسيط",
    coreConceptCode: `class GreetingText extends StatelessWidget {
  final String name;
  const GreetingText({super.key, required this.name});

  @override
  Widget build(BuildContext context) {
    return Text('أهلاً بك يا $name', style: const TextStyle(fontSize: 18));
  }
}`,
    securityTip: "لا تضع مفاتيح الخادم الخاصة داخل تطبيق Flutter؛ استخدم واجهة API خلفية واستعمل flutter_secure_storage للرموز.",
    miniProject: "أنشئ تطبيق قائمة مهام يعمل على أندرويد وآيفون بقاعدة بيانات محلية.",
    accentColor: "#0ea5e9",
  },
  {
    id: "bash",
    name: "Bash / Shell",
    arabicName: "باش وأوامر لينكس",
    category: "systems",
    categoryLabel: "الأنظمة والأداء",
    level: "مبتدئ",
    year: "1989",
    bestFor: "إدارة الخوادم · الأتمتة · DevOps · الأمن السيبراني",
    overview:
      "أداة لا غنى عنها لأي مبرمج أو مختص أمن سيبراني للتحكم السريع بخوادم Linux، تحليل السجلات، وأتمتة النسخ الاحتياطي.",
    roadmapSteps: [
      "التنقل وإدارة الملفات والصلاحيات (ls, cd, cp, chmod, chown)",
      "التعامل مع النصوص والبحث (grep, awk, sed, cut, pipes)",
      "كتابة سكربتات بالشروط والحلقات والمتغيرات",
      "مراقبة الشبكة والعمليات (ps, ss, curl, journalctl)",
      "جدولة المهام عبر cron وتأمين SSH",
    ],
    helloCode: `#!/usr/bin/env bash
set -euo pipefail
echo "مرحباً من سطر أوامر لينكس!"`,
    helloLang: "bash",
    coreConceptTitle: "سكربت نسخ احتياطي آمن ومضبوط",
    coreConceptCode: `#!/usr/bin/env bash
set -euo pipefail
BACKUP_DIR="./backups"
mkdir -p "$BACKUP_DIR"
STAMP=$(date +%Y%m%d_%H%M%S)
tar -czf "$BACKUP_DIR/site_$STAMP.tar.gz" ./public`,
    securityTip: "ضع المتغيرات دائماً بين علامتي تنصيص \"$VAR\" لتفادي حقن المسافات وتنفيذ الأوامر غير المقصود، وابدأ بـ set -euo pipefail.",
    miniProject: "اكتب سكربت يبحث في سجل خادم ويب عن أكثر 5 عناوين IP طلباً.",
    accentColor: "#0f766e",
  },
];
