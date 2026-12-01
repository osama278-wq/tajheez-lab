import { useState } from 'react';
import {
  Check,
  ClipboardCopy,
  FileText,
  PhoneCall,
  ShieldAlert,
  X,
} from 'lucide-react';

interface Emergency9999ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenIncidentReporter: () => void;
}

const CALL_SCRIPT_TEMPLATE = `بلاغ طوارئ مخبرية — مدرسة [اسم المدرسة]، ولاية [اسم الولاية]، محافظة [اسم المحافظة].
نوع الحادث: [رذاذ عين / حرق / صدمة كهربائية / تسرب كيميائي].
المادة المسببة (إن وجدت): [اسم المادة وتركيزها].
عدد المصابين وحالة الوعي: [العدد والحالة].
الإجراء الجاري حالياً: [غسل عين / فصل قاطع / إخلاء الطلبة].`;

export function Emergency9999Modal({
  isOpen,
  onClose,
  onOpenIncidentReporter,
}: Emergency9999ModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(CALL_SCRIPT_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-modal-title"
      className="no-print fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#DC2626] text-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 shrink-0" aria-hidden="true" />
            <div>
              <h2 id="emergency-modal-title" className="text-lg font-bold">
                مركز الطوارئ العُماني (9991) ومرجع نظام (طارئ)
              </h2>
              <p className="text-xs text-red-100 mt-0.5">
                الهيئة العامة للدفاع المدني والإسعاف · وزارة التربية والتعليم بسلطنة عُمان
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الطوارئ"
            className="p-2 rounded-lg text-white/90 hover:bg-red-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Primary Call Strip */}
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-red-800 dark:text-red-300">
                الخط الساخن المعتمد للطوارئ في سلطنة عُمان
              </div>
              <div className="text-3xl font-bold font-mono tabular-nums text-[#DC2626] dark:text-red-400 mt-1">
                9991
              </div>
              <div className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                شرطة عُمان السلطانية · هيئة الدفاع المدني والإسعاف (على مدار الساعة)
              </div>
            </div>
            <a
              href="tel:9991"
              className="h-12 px-5 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <PhoneCall className="w-4 h-4" aria-hidden="true" />
              <span>اتصال فوري بـ 9991</span>
            </a>
          </div>

          {/* Tare' Reporting Sequence */}
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-3">
              تسلسل التبليغ المعتمد في المدارس العُمانية — نظام (طارئ)
            </h3>
            <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
              <li>
                <span className="font-semibold text-slate-900 dark:text-slate-100">تأمين الأرواح والإسعاف الفوري:</span>{' '}
                ابدأ بروتوكول الغسل أو الفصل الكهربائي وإخلاء الطلبة قبل أي إجراء إداري.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-slate-100">إبلاغ 9991 في الحالات الحرجة:</span>{' '}
                الحروق الواسعة، رذاذ القلويات والأحماض بالعين، الصدمة الكهربائية، اختناق الغازات، أو الحرائق.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-slate-100">التنسيق الداخلي الفوري:</span>{' '}
                استدعاء الممرض المدرسي (الصحة المدرسية) وإبلاغ مدير المدرسة وولي الأمر عند التحويل الطبي.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-slate-100">تسجيل البلاغ في نظام (طارئ):</span>{' '}
                توثيق تفاصيل الحادث، المادة الكيميائية (SDS)، والإجراءات المتخذة ورفعها عبر البوابة التعليمية / نظام طارئ لمتابعة المديرية.
              </li>
            </ol>
          </div>

          {/* Quick Verbal Script */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 bg-slate-50 dark:bg-slate-800/60">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                نموذج البلاغ الشفهي السريع عند الاتصال بـ 9991
              </span>
              <button
                type="button"
                onClick={handleCopyScript}
                className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#059669]" />
                    <span className="text-[#059669]">تم النسخ</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-3.5 h-3.5" />
                    <span>نسخ النموذج</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-xs leading-6 text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-sans">
              {CALL_SCRIPT_TEMPLATE}
            </pre>
          </div>

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              إغلاق
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenIncidentReporter();
              }}
              className="h-10 px-4 rounded-lg bg-[#0284C7] hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>فتح نموذج تقرير حادث (نظام طارئ)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
