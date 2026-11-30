import { useEffect, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  Droplets,
  Flame,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  Shield,
  Siren,
  Thermometer,
  X,
} from 'lucide-react';
import type { ChemicalSds } from '../types/labSafety';
import { formatTimerSeconds } from '../utils/labSafetyLogic';

interface SdsEmergencyModalProps {
  chemical: ChemicalSds | null;
  onClose: () => void;
  onJumpToTriageWithWashMinutes: (protocolId: string, washMinutes: 15 | 30) => void;
  onOpenEmergencyModal: () => void;
}

export function SdsEmergencyModal({
  chemical,
  onClose,
  onJumpToTriageWithWashMinutes,
  onOpenEmergencyModal,
}: SdsEmergencyModalProps) {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    (chemical?.washMinutes ?? 15) * 60
  );
  const [isRunning, setIsRunning] = useState(false);

  // Reset countdown whenever a different chemical opens in Emergency Mode
  useEffect(() => {
    if (!chemical) return;
    setIsRunning(false);
    setRemainingSeconds(chemical.washMinutes * 60);
  }, [chemical]);

  // Escape key closes modal
  useEffect(() => {
    if (!chemical) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chemical, onClose]);

  // Countdown tick
  useEffect(() => {
    if (!isRunning || remainingSeconds <= 0) {
      if (remainingSeconds <= 0 && isRunning) {
        setIsRunning(false);
      }
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, remainingSeconds]);

  if (!chemical) return null;

  const totalSeconds = chemical.washMinutes * 60;
  const progressPercent =
    totalSeconds > 0
      ? Math.round(((totalSeconds - remainingSeconds) / totalSeconds) * 100)
      : 0;
  const isExtended30Min = chemical.washMinutes === 30;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sds-emergency-title"
      className="no-print fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* High-Contrast Crimson Emergency Header */}
        <div className="sticky top-0 z-10 bg-[#DC2626] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <Siren className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-red-100">
                وضع الطوارئ للمادة · الأقسام الحرجة فقط (٤ · ٥ · ٦ · ٨)
              </div>
              <h2
                id="sds-emergency-title"
                className="text-lg sm:text-xl font-bold leading-snug mt-0.5 truncate"
              >
                {chemical.nameAr}
              </h2>
              <div className="text-xs text-red-100 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span dir="ltr" className="font-mono tabular-nums font-bold">
                  CAS {chemical.casNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span>{chemical.physicalStateLabel}</span>
                {chemical.flashPoint && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>نقطة الوميض: {chemical.flashPoint}</span>
                  </>
                )}
                {chemical.phValue && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>pH: {chemical.phValue}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق وضع الطوارئ للمادة"
            className="p-2 rounded-lg text-white/90 hover:bg-red-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Embedded Auto-Configured Wash Timer (15 or 30 min based on material) */}
          <section
            aria-label="مؤقت الغسل التلقائي للمادة"
            className={`rounded-xl border-2 p-4 sm:p-5 space-y-4 ${
              isExtended30Min
                ? 'bg-red-50/70 dark:bg-red-950/35 border-[#DC2626]'
                : 'bg-sky-50/70 dark:bg-sky-950/30 border-[#0284C7]'
            }`}
          >
            {isExtended30Min && (
              <div className="bg-[#DC2626] text-white rounded-lg px-3.5 py-2.5 flex items-start gap-2 text-xs sm:text-sm font-bold">
                <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {chemical.washSpecialAlert ??
                    'تنبيه خاص لطول مدة الغسل: يلزم غسل العين والجلد بالماء الجاري فوراً وبشكل مستمر لمدة 30 دقيقة على الأقل مع النقل الطبي الفوري!'}
                </span>
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div
                  className={`text-xs font-bold flex items-center gap-1.5 ${
                    isExtended30Min
                      ? 'text-[#DC2626] dark:text-red-400'
                      : 'text-[#0284C7] dark:text-sky-400'
                  }`}
                >
                  <Droplets className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    مؤقت الغسل المبرمج تلقائياً لهذه المادة ({chemical.washMinutes} دقيقة على الأقل)
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span
                    data-testid="sds-emergency-timer-display"
                    className={`text-4xl font-bold font-mono tabular-nums ${
                      isExtended30Min
                        ? 'text-[#DC2626] dark:text-red-400'
                        : 'text-[#0284C7] dark:text-sky-400'
                    }`}
                  >
                    {formatTimerSeconds(remainingSeconds)}
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" aria-hidden="true" />
                    <span>ماء فاتر 16–38 °C · انزع الملابس أثناء الغسل</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  className={`h-10 px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    isRunning
                      ? 'bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white'
                      : isExtended30Min
                        ? 'bg-[#DC2626] hover:bg-red-700 text-white'
                        : 'bg-[#0284C7] hover:bg-sky-700 text-white'
                  }`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>إيقاف مؤقت</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>بدء مؤقت الغسل ({chemical.washMinutes} د)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setRemainingSeconds(chemical.washMinutes * 60);
                  }}
                  aria-label="إعادة ضبط مؤقت غسل المادة"
                  className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إعادة</span>
                </button>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-white/90 dark:bg-slate-800 overflow-hidden border border-slate-200/70 dark:border-slate-700">
              <div
                className={`h-full transition-all duration-300 ${
                  isExtended30Min ? 'bg-[#DC2626]' : 'bg-[#0284C7]'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJumpToTriageWithWashMinutes(
                    chemical.firstAid.linkedProtocolId,
                    chemical.washMinutes
                  );
                }}
                className="text-xs font-bold text-[#0284C7] dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 inline-flex items-center gap-1 underline underline-offset-4 cursor-pointer"
              >
                <span>
                  فتح شاشة الفرز السريع مع ضبط المؤقت على {chemical.washMinutes} دقيقة
                </span>
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEmergencyModal();
                }}
                className="h-8 px-3 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                <span>اتصال 9999 · نظام طارئ</span>
              </button>
            </div>
          </section>

          {/* SECTION 4: الإسعافات الأولية */}
          <section
            aria-labelledby="emg-sec-4"
            className="bg-white dark:bg-slate-950/60 border border-sky-200 dark:border-sky-800 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#0284C7] dark:text-sky-400 shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-bold text-[#0284C7] dark:text-sky-400">القسم ٤ (SDS Section 4)</div>
                <h3 id="emg-sec-4" className="text-base font-bold text-slate-900 dark:text-slate-100">
                  الإسعافات الأولية الفورية
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-lg p-3.5">
                <div className="text-xs font-bold text-[#0284C7] dark:text-sky-400">ملامسة العين</div>
                <p className="text-sm text-slate-900 dark:text-slate-100 mt-1 leading-relaxed">
                  {chemical.firstAid.eye}
                </p>
              </div>
              <div className="bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-lg p-3.5">
                <div className="text-xs font-bold text-[#0284C7] dark:text-sky-400">ملامسة الجلد</div>
                <p className="text-sm text-slate-900 dark:text-slate-100 mt-1 leading-relaxed">
                  {chemical.firstAid.skin}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">الاستنشاق</div>
                <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                  {chemical.firstAid.inhalation}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">الابتلاع</div>
                <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                  {chemical.firstAid.ingestion}
                </p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-950/35 border border-red-300 dark:border-red-800 rounded-lg p-3 flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-red-950 dark:text-red-100">
              <AlertOctagon className="w-4 h-4 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{chemical.fatalWarning}</span>
            </div>
          </section>

          {/* SECTION 5 & SECTION 6: الإطفاء + معالجة الانسكاب */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section
              aria-labelledby="emg-sec-5"
              className="bg-red-50/40 dark:bg-red-950/25 border border-red-200 dark:border-red-900/60 rounded-xl p-4 sm:p-5 space-y-2"
            >
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#DC2626] dark:text-red-400 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs font-bold text-[#DC2626] dark:text-red-400">القسم ٥ (SDS Section 5)</div>
                  <h3 id="emg-sec-5" className="text-base font-bold text-slate-900 dark:text-slate-100">
                    إجراءات الإطفاء ومكافحة الحريق
                  </h3>
                </div>
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed pt-1">
                {chemical.fireControl}
              </p>
            </section>

            <section
              aria-labelledby="emg-sec-6"
              className="bg-amber-50/50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/60 rounded-xl p-4 sm:p-5 space-y-2"
            >
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-[#D97706] dark:text-amber-400 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs font-bold text-[#D97706] dark:text-amber-400">القسم ٦ (SDS Section 6)</div>
                  <h3 id="emg-sec-6" className="text-base font-bold text-slate-900 dark:text-slate-100">
                    معالجة الانسكاب والاحتواء
                  </h3>
                </div>
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed pt-1">
                {chemical.spillControl}
              </p>
            </section>
          </div>

          {/* SECTION 8: معدات الوقاية الشخصية المطلوبة (PPE) */}
          <section
            aria-labelledby="emg-sec-8"
            className="bg-emerald-50/50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#059669] dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-bold text-[#059669] dark:text-emerald-400">القسم ٨ (SDS Section 8)</div>
                <h3 id="emg-sec-8" className="text-base font-bold text-slate-900 dark:text-slate-100">
                  معدات الوقاية الشخصية المطلوبة (PPE)
                </h3>
              </div>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-800 dark:text-slate-200 list-disc list-inside leading-relaxed">
              {chemical.ppeRequired.map((ppe, idx) => (
                <li key={idx}>{ppe}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
