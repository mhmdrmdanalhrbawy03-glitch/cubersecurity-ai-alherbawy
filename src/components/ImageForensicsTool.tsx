import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, ScanSearch, Upload } from "lucide-react";

interface ForensicsReport {
  fileName: string;
  fileType: string;
  sizeKb: number;
  width: number;
  height: number;
  origDataUrl: string;
  elaDataUrl: string;
  avgDiff: number;
  maxDiff: number;
  markers: Array<{ label: string; kind: "ai" | "editor" | "meta" }>;
}

const KNOWN_MARKERS: Array<{ pattern: RegExp; label: string; kind: "ai" | "editor" | "meta" }> = [
  { pattern: /midjourney/i, label: "إشارة نصية إلى Midjourney", kind: "ai" },
  { pattern: /dall[\s-]?e|openai/i, label: "إشارة نصية إلى DALL-E / OpenAI", kind: "ai" },
  { pattern: /stable[\s-]?diffusion|automatic1111|comfyui|sdxl|flux/i, label: "إشارة إلى Stable Diffusion / ComfyUI", kind: "ai" },
  { pattern: /adobe\s*firefly|generative\s*fill/i, label: "إشارة إلى Adobe Firefly / Generative Fill", kind: "ai" },
  { pattern: /c2pa|jumbf|content\s*credentials/i, label: "بيانات توثيق مصدر (C2PA / Content Credentials)", kind: "meta" },
  { pattern: /photoshop|adobe\s*xmp|lightroom/i, label: "إشارة إلى برنامج تعديل Adobe Photoshop / Lightroom", kind: "editor" },
  { pattern: /\bgimp\b/i, label: "إشارة إلى برنامج تعديل GIMP", kind: "editor" },
  { pattern: /\bcanva\b/i, label: "إشارة إلى التصميم عبر Canva", kind: "editor" },
  { pattern: /\bexif\b/i, label: "وجود ترويسة بيانات وصفية EXIF", kind: "meta" },
];

export function ImageForensicsTool() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ForensicsReport | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("الحد الأقصى لحجم الصورة 10 ميجابايت.");
      return;
    }

    setLoading(true);
    setError(null);
    setReport(null);

    try {
      // 1. Safe binary header metadata marker scan (100% local in browser)
      const buf = await file.arrayBuffer();
      const headBytes = new Uint8Array(buf.slice(0, Math.min(buf.byteLength, 256_000)));
      const tailStart = Math.max(0, buf.byteLength - 64_000);
      const tailBytes = new Uint8Array(buf.slice(tailStart));
      const decoder = new TextDecoder("latin1");
      const rawText = decoder.decode(headBytes) + "\n" + decoder.decode(tailBytes);

      const markers = KNOWN_MARKERS.filter((m) => m.pattern.test(rawText)).map(({ label, kind }) => ({ label, kind }));

      // 2. Load image into canvas for Error Level Analysis (ELA)
      const origDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("تعذر قراءة الصورة."));
        reader.readAsDataURL(file);
      });

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("تعذر فك ترميز الصورة."));
        image.src = origDataUrl;
      });

      const maxDim = 560;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));

      const origCanvas = document.createElement("canvas");
      origCanvas.width = w;
      origCanvas.height = h;
      const oCtx = origCanvas.getContext("2d");
      if (!oCtx) throw new Error("Canvas غير متاح.");
      oCtx.drawImage(img, 0, 0, w, h);

      const recompressedUrl = origCanvas.toDataURL("image/jpeg", 0.9);
      const recompImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i2 = new Image();
        i2.onload = () => resolve(i2);
        i2.onerror = () => reject(new Error("تعذر إعادة ضغط الصورة للتحليل."));
        i2.src = recompressedUrl;
      });

      const recompCanvas = document.createElement("canvas");
      recompCanvas.width = w;
      recompCanvas.height = h;
      const rCtx = recompCanvas.getContext("2d");
      if (!rCtx) throw new Error("Canvas غير متاح.");
      rCtx.drawImage(recompImg, 0, 0, w, h);

      const origData = oCtx.getImageData(0, 0, w, h).data;
      const recompData = rCtx.getImageData(0, 0, w, h).data;
      const diffCanvas = document.createElement("canvas");
      diffCanvas.width = w;
      diffCanvas.height = h;
      const dCtx = diffCanvas.getContext("2d");
      if (!dCtx) throw new Error("Canvas غير متاح.");
      const diffImg = dCtx.createImageData(w, h);

      let sumDiff = 0;
      let maxDiff = 0;
      const pixelCount = w * h;
      const gain = 12;

      for (let i = 0; i < origData.length; i += 4) {
        const dr = Math.abs(origData[i] - recompData[i]);
        const dg = Math.abs(origData[i + 1] - recompData[i + 1]);
        const db = Math.abs(origData[i + 2] - recompData[i + 2]);
        const avg = (dr + dg + db) / 3;
        sumDiff += avg;
        if (avg > maxDiff) maxDiff = avg;

        diffImg.data[i] = Math.min(255, dr * gain);
        diffImg.data[i + 1] = Math.min(255, dg * gain);
        diffImg.data[i + 2] = Math.min(255, db * gain);
        diffImg.data[i + 3] = 255;
      }

      dCtx.putImageData(diffImg, 0, 0);

      setReport({
        fileName: file.name,
        fileType: file.type,
        sizeKb: Math.round(file.size / 1024),
        width: img.width,
        height: img.height,
        origDataUrl,
        elaDataUrl: diffCanvas.toDataURL("image/png"),
        avgDiff: Number((sumDiff / pixelCount).toFixed(2)),
        maxDiff: Number(maxDiff.toFixed(1)),
        markers,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر تحليل الصورة.");
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-sky-950/30 border border-blue-200 dark:border-sky-900/60 text-xs text-blue-950 dark:text-sky-200 leading-relaxed">
        <strong>خصوصيتك أولاً:</strong> يتم فحص الصورة بالكامل داخل متصفح جهازك (تحليل بيانات البايتات + خريطة ELA). لا تُرفع الصورة أبداً إلى أي خادم.
      </div>

      <label className="flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-600 dark:hover:border-sky-500 bg-slate-50/70 dark:bg-slate-950/50 cursor-pointer transition-colors text-center">
        {loading ? (
          <Loader2 className="w-8 h-8 animate-spin text-blue-700 dark:text-sky-400" />
        ) : (
          <Upload className="w-8 h-8 text-blue-700 dark:text-sky-400" />
        )}
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">اضغط لاختيار صورة للفحص (JPG / PNG / WebP)</p>
          <p className="text-xs text-slate-500 mt-1">الحد الأقصى 10 ميجابايت · بدون رفع خارج جهازك</p>
        </div>
        <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
      </label>

      {error && (
        <p className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      {report && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">الأبعاد</p>
              <p className="text-sm font-mono font-bold mt-1" dir="ltr">{report.width}×{report.height}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">الحجم</p>
              <p className="text-sm font-mono font-bold mt-1" dir="ltr">{report.sizeKb} KB</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">متوسط فرق ELA</p>
              <p className="text-sm font-mono font-bold mt-1" dir="ltr">{report.avgDiff}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">علامات مرصودة</p>
              <p className="text-sm font-mono font-bold mt-1" dir="ltr">{report.markers.length}</p>
            </div>
          </div>

          {/* Metadata Markers */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <ScanSearch className="w-4 h-4 text-blue-700 dark:text-sky-400" />
              <span>نتائج فحص البيانات الوصفية (Metadata / AI Markers)</span>
            </h3>
            {report.markers.length === 0 ? (
              <div className="flex items-start gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>لم يتم العثور على علامات نصية صريحة لأدوات الذكاء الاصطناعي أو برامج التعديل (علماً أن منصات التواصل تحذف أغلب البيانات الوصفية تلقائياً عند إعادة الرفع).</span>
              </div>
            ) : (
              <div className="space-y-2">
                {report.markers.map((m, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-medium ${
                      m.kind === "ai"
                        ? "border-red-200 bg-red-50/70 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                        : m.kind === "editor"
                          ? "border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
                          : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Side-by-side Original vs ELA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950">
              <p className="text-xs text-slate-300 px-3 py-2 bg-slate-900">الصورة الأصلية</p>
              <img src={report.origDataUrl} alt="الصورة الأصلية" className="w-full max-h-[340px] object-contain" />
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950">
              <p className="text-xs text-slate-300 px-3 py-2 bg-slate-900">خريطة فروقات الضغط (ELA)</p>
              <img src={report.elaDataUrl} alt="خريطة ELA" className="w-full max-h-[340px] object-contain" />
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            ملاحظة فنية مهمة: في خريطة ELA، الأجزاء الساطعة جداً مقارنةً بما حولها قد تشير إلى منطقة معدّلة أو ملصقة بضغط مختلف. ومع ذلك، فإن هذا التحليل يُعد <strong>مؤشراً مساعداً فقط</strong> وليس دليلاً جنائياً قاطعاً وحده.
          </p>
        </div>
      )}
    </div>
  );
}
