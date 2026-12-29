import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { CheckCircle2, Loader2, LogOut, MailCheck, ShieldCheck, X } from "lucide-react";
import { auth, googleProvider } from "../lib/firebase";
import type { UserProgress } from "../types/app";

interface AuthModalProps {
  open: boolean;
  user: User | null;
  progress: UserProgress | null;
  onClose: () => void;
  onSignedOut?: () => void;
}

function mapAuthErrorAr(code: string): string {
  switch (code) {
    case "auth/popup-closed-by-user":
      return "تم إغلاق نافذة تسجيل الدخول قبل إكمال العملية.";
    case "auth/popup-blocked":
      return "حظر المتصفح النافذة المنبثقة. اسمح بالنوافذ المنبثقة لهذا الموقع وحاول مجدداً.";
    case "auth/operation-not-allowed":
      return "تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في لوحة تحكم Firebase (Authentication → Sign-in method). يمكنك استخدام زر Google الآن أو تفعيل Email/Password من الإعدادات.";
    case "auth/email-already-in-use":
      return "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول أو استعادة كلمة المرور.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
    case "auth/weak-password":
      return "كلمة المرور ضعيفة؛ اختر 6 أحرف على الأقل ويفضل 12 حرفاً مع أرقام ورموز.";
    case "auth/invalid-email":
      return "صيغة البريد الإلكتروني غير صحيحة.";
    case "auth/too-many-requests":
      return "محاولات كثيرة متتالية. انتظر قليلاً ثم أعد المحاولة.";
    default:
      return "تعذر إتمام العملية حالياً. تحقق من الاتصال وحاول مرة أخرى.";
  }
}

export function AuthModal({ open, user, progress, onClose, onSignedOut }: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "register" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      setError(mapAuthErrorAr(code));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      if (tab === "login") {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onClose();
      } else if (tab === "register") {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
        }
        await sendEmailVerification(cred.user);
        setNotice("تم إنشاء حسابك! أرسلنا رابط تفعيل إلى بريدك الإلكتروني لتأمين المزامنة السحابية.");
        setPassword("");
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.");
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      setError(mapAuthErrorAr(code));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      await sendEmailVerification(user);
      setNotice("تمت إعادة إرسال رابط التفعيل إلى بريدك الإلكتروني.");
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      setError(mapAuthErrorAr(code));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      onSignedOut?.();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {user ? "حسابي وتقدمي" : tab === "login" ? "تسجيل الدخول إلى مدار" : tab === "register" ? "إنشاء حساب جديد" : "استعادة كلمة المرور"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {user ? (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "صورة الحساب"}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-blue-700 text-white flex items-center justify-center text-xl font-bold shrink-0">
                    {(user.displayName || user.email || "م").slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {user.displayName || progress?.displayName || "متعلم مدار"}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono" dir="ltr">
                    {user.email}
                  </p>
                  <p className="text-xs mt-1 inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    {user.emailVerified ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>بريد موثّق · المزامنة السحابية مفعّلة</span>
                      </>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400">البريد غير موثّق بعد</span>
                    )}
                  </p>
                </div>
              </div>

              {!user.emailVerified && (
                <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 space-y-2 text-xs text-amber-900 dark:text-amber-200">
                  <p>يرجى الضغط على رابط التفعيل المرسل إلى بريدك الإلكتروني لتفعيل الحفظ السحابي لمحادثاتك وتقدمك.</p>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResendVerification}
                    className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300 underline cursor-pointer"
                  >
                    <MailCheck className="w-3.5 h-3.5" />
                    <span>إعادة إرسال رابط التفعيل</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 border-y border-slate-200 dark:border-slate-800 py-4 text-center">
                <div>
                  <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {progress?.completedLanguageIds.length || 0}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">لغة مكتملة</p>
                </div>
                <div>
                  <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {progress?.completedLessonIds.length || 0}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">درس مكتمل</p>
                </div>
                <div>
                  <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {progress?.completedChecklistIds.length || 0}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">خطوة حماية</p>
                </div>
              </div>

              {notice && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-800 dark:text-emerald-300">
                  {notice}
                </div>
              )}
              {error && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-800 dark:text-red-300">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0 mt-0.5" />
                <span>سجّل دخولك لحفظ تقدمك في جميع لغات البرمجة وقائمة حماية الحسابات ومحادثات المساعد الذكي على السحابة.</span>
              </div>

              {/* Primary Google button */}
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.82-.07-1.64-.21-2.44H12v4.62h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.8Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.1A12 12 0 0 0 12 24Z" />
                  <path fill="#FBBC05" d="M5.39 14.32A7.2 7.2 0 0 1 5 12c0-.8.14-1.58.39-2.32v-3.1H1.4A12 12 0 0 0 0 12c0 1.94.46 3.77 1.4 5.42l3.99-3.1Z" />
                  <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.58l3.99 3.1A7.18 7.18 0 0 1 12 4.77Z" />
                </svg>
                <span>المتابعة بحساب Google</span>
              </button>

              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span>أو بالبريد الإلكتروني</span>
                <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              {/* Mode tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => { setTab("login"); setError(null); setNotice(null); }}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    tab === "login" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm" : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  تسجيل الدخول
                </button>
                <button
                  type="button"
                  onClick={() => { setTab("register"); setError(null); setNotice(null); }}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    tab === "register" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm" : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  إنشاء حساب
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                {tab === "register" && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      الاسم
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="مثال: محمد أحمد"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>

                {tab !== "reset" && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      كلمة المرور
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-800 dark:text-red-300 leading-relaxed">
                    {error}
                  </div>
                )}

                {notice && (
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                    {notice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {tab === "login"
                      ? "دخول"
                      : tab === "register"
                        ? "إنشاء الحساب"
                        : "إرسال رابط الاستعادة"}
                  </span>
                </button>

                {tab === "login" && (
                  <button
                    type="button"
                    onClick={() => { setTab("reset"); setError(null); setNotice(null); }}
                    className="w-full text-center text-xs text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-sky-400 cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                )}
                {tab === "reset" && (
                  <button
                    type="button"
                    onClick={() => { setTab("login"); setError(null); setNotice(null); }}
                    className="w-full text-center text-xs text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-sky-400 cursor-pointer"
                  >
                    العودة لتسجيل الدخول
                  </button>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
