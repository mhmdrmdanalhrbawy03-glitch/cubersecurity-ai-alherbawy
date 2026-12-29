import { useState } from "react";
import { FileText, Info, ShieldCheck } from "lucide-react";
import { BRAND_IMAGES } from "../data/content";

type AboutTab = "about" | "privacy" | "terms";

export function AboutPages({ initialTab = "about" }: { initialTab?: AboutTab }) {
  const [tab, setTab] = useState<AboutTab>(initialTab);

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-4">
        <div className="flex items-center gap-3.5">
          <img
            src={BRAND_IMAGES.icon}
            alt="شعار منصة مدار"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-800 shrink-0"
          />
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-sky-400">عن الموقع</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              منصة مدار — برعاية وتطوير محمد رمضان الحرباوي
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["about", "من نحن", Info],
              ["privacy", "سياسة الخصوصية", ShieldCheck],
              ["terms", "شروط الاستخدام", FileText],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                tab === id
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-sky-600 dark:border-sky-600"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {tab === "about" && (
          <>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">رسالتنا</h2>
            <p>
              تهدف منصة <strong>مدار</strong> — برعاية وتطوير <strong>محمد رمضان الحرباوي</strong> — إلى تمكين المستخدم العربي والمبرمج من تعلّم لغات البرمجة وبناء المواقع والذكاء الاصطناعي، إلى جانب التوعية العملية بالأمن السيبراني، ومواجهة الابتزاز الإلكتروني، وحماية الحسابات والأجهزة بأسلوب هادئ وواضح وقانوني.
            </p>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">ماذا تضم المنصة؟</h3>
            <ul className="list-disc pr-5 space-y-1.5">
              <li>محرر أكواد متكامل (مدار Studio) بتجربة قريبة من VS Code مع معاينة حية ومساعد مدمج.</li>
              <li>موسوعة لـ 17 لغة برمجة ودليل عملي من 7 مراحل لإنشاء مواقع الويب.</li>
              <li>18 أداة برمجية وأمنية (من بينها فحص الصور ELA، فحص التسريبات k-Anonymity، تتبع الروابط، ومحلل السجلات).</li>
              <li>قسم «حماية» لمكافحة الابتزاز، مركز العثور على الهاتف وفحص IMEI، وقسم «الفرمطة».</li>
              <li>أكاديمية الأمن السيبراني (36 درساً عملياً) ومحاكي كشف الهندسة الاجتماعية.</li>
              <li>مساعد ذكي مطوّر بـ 9 أوضاع متخصصة وبث مباشر فوري للإجابات.</li>
            </ul>
          </>
        )}

        {tab === "privacy" && (
          <>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">سياسة الخصوصية</h2>
            <ul className="list-disc pr-5 space-y-2">
              <li><strong>فحص محلي أولاً:</strong> كلمات المرور، أرقام IMEI، الصور المفحوصة في مختبر الصور (ELA)، ملفات محرر الأكواد، وسجلات الأمان تُعالَج محلياً داخل متصفحك فقط ولا تُرفع أو تُخزَّن على خوادمنا.</li>
              <li><strong>فحص التسريب الآمن (k-Anonymity):</strong> عند فحص تسريب كلمة مرور يُرسل أول 5 أحرف فقط من بصمة SHA-1، دون إرسال الكلمة نفسها أبداً.</li>
              <li><strong>المحادثات مع المساعد الذكي:</strong> تُرسل النصوص التي تكتبها لإنتاج الإجابة ولا نحتفظ بها في قاعدة بيانات خارجية ما لم تسجّل الدخول وتفعّل المزامنة السحابية لحسابك.</li>
              <li><strong>حسابك وتقدمك:</strong> عند تسجيل الدخول، تُحفظ تفضيلاتك وتقدمك التعليمي ومحادثاتك بشكل معزول ومرتبط بحسابك فقط.</li>
            </ul>
          </>
        )}

        {tab === "terms" && (
          <>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">شروط الاستخدام</h2>
            <ul className="list-disc pr-5 space-y-2">
              <li><strong>استخدام تعليمي ودفاعي فقط:</strong> جميع الأدوات والشروحات مخصّصة للتعلّم، فحص مشاريعك وحساباتك الخاصة، والدفاع الرقمي القانوني فقط.</li>
              <li><strong>إخلاء مسؤولية الفحوصات:</strong> نتائج فحص الروابط، الصور (ELA)، أو الكود هي مؤشرات مساعدة وتوعوية وليست بديلاً عن التدقيق الجنائي أو الاستشارة القانونية الرسمية.</li>
              <li><strong>الطوارئ والبلاغات:</strong> في حالات الابتزاز أو التهديد الفعلي، يُرجى التوجه فوراً للجهات الرسمية المختصة في بلدك (مثل مباحث الإنترنت 108 أو خط نجدة الطفل 16000 في مصر).</li>
              <li><strong>حقوق التطوير:</strong> منصة مدار برعاية وتطوير محمد رمضان الحرباوي.</li>
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
