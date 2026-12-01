import { useEffect } from 'react';
import { AlertOctagon, PhoneCall, Printer, ShieldAlert, X } from 'lucide-react';
import type { ChemicalSds, SavedIncidentReport } from '../types/labSafety';

interface EmsHandoverCardModalProps {
  report: SavedIncidentReport | null;
  linkedSds?: ChemicalSds;
  onClose: () => void;
}

function HandoverSheetBody({
  report,
  linkedSds,
}: {
  report: SavedIncidentReport;
  linkedSds?: ChemicalSds;
}) {
  return (
    <div
      dir="rtl"
      className="bg-white text-slate-900 border-2 border-slate-900 rounded-xl overflow-hidden text-right"
    >
      {/* Urgent Medical Handover Header */}
      <div className="bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-7 h-7 text-red-400 shrink-0" aria-hidden="true" />
          <div>
            <div className="text-[11px] text-slate-300 font-semibold">
              سلطنة عُمان · وزارة التربية والتعليم · نموذج تسليم طبي طارئ (EMS Handover)
            </div>
            <h2 className="text-lg sm:text-xl font-bold mt-0.5">
              بطاقة تسليم مصاب للإسعاف (9991) / قسم الطوارئ بالمستشفى
            </h2>
          </div>
        </div>

        <div className="text-left shrink-0">
          <div className="text-[11px] text-slate-300">مرجع نظام طارئ</div>
          <div className="text-sm font-mono tabular-nums font-bold text-amber-300">
            {report.referenceCode}
          </div>
        </div>
      </div>

      {/* Critical EMS Alerts: Tourniquet / Laser / 30-min Wash */}
      {(report.tourniquetTime || report.laserDetails || linkedSds?.washMinutes === 30) && (
        <div className="bg-red-50 border-b-2 border-[#DC2626] px-5 py-3 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#DC2626]">
            <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>تنبيهات طبية حرجة لطاقم الإسعاف وطبيب الطوارئ</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold text-red-950">
            {report.tourniquetTime && (
              <div className="bg-white border border-red-300 rounded-lg px-3 py-2">
                وقت وضع الرباط الضاغط (Tourniquet):{' '}
                <span className="font-mono tabular-nums text-base text-[#DC2626]">
                  {report.tourniquetTime}
                </span>
              </div>
            )}
            {report.laserDetails && (
              <div className="bg-white border border-red-300 rounded-lg px-3 py-2">
                بيانات الليزر / الإشعاع (لطب العيون): {report.laserDetails}
              </div>
            )}
            {linkedSds?.washMinutes === 30 && (
              <div className="bg-white border border-red-300 rounded-lg px-3 py-2 sm:col-span-2">
                تنبيه مادة حرجة ({linkedSds.nameAr}): تتطلب غسلاً مستمراً لمدة 30 دقيقة على الأقل وفق SDS القسم ٤.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="p-5 space-y-4 text-xs">
        {/* Patient & Incident Identification Table */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="border border-slate-300 rounded-lg p-3 space-y-1">
            <div className="text-[11px] font-bold text-slate-500">
              بيانات المصاب / الطالب
            </div>
            <div className="text-sm font-bold text-slate-900">
              {report.studentNameGrade?.trim() || 'غير محدد (راجع فني المختبر)'}
            </div>
            <div className="text-slate-700">
              عدد المصابين:{' '}
              <strong className="font-mono tabular-nums">{report.injuredCount}</strong> ·
              مستوى الخطورة:{' '}
              <strong
                className={
                  report.severity === 'طارئ حرج'
                    ? 'text-[#DC2626]'
                    : report.severity === 'متوسط'
                      ? 'text-[#D97706]'
                      : 'text-[#059669]'
                }
              >
                {report.severity}
              </strong>
            </div>
          </div>

          <div className="border border-slate-300 rounded-lg p-3 space-y-1">
            <div className="text-[11px] font-bold text-slate-500">
              الموقع والزمن
            </div>
            <div className="text-sm font-bold text-slate-900">
              {report.schoolName} ({report.governorate})
            </div>
            <div className="text-slate-700">
              {report.labType} · التاريخ:{' '}
              <span className="font-mono tabular-nums font-bold">
                {report.incidentDate}
              </span>{' '}
              · الوقت:{' '}
              <span className="font-mono tabular-nums font-bold">
                {report.incidentTime}
              </span>
            </div>
          </div>
        </div>

        {/* Causative Agent + Auto-Attached SDS Block */}
        <div className="border border-amber-300 bg-amber-50/40 rounded-lg p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-sm text-slate-900">
              نوع الحادث: {report.incidentType}
            </div>
            <div className="font-bold text-[#D97706]">
              المادة أو الجهاز المسبب: {report.involvedMaterial}
            </div>
          </div>

          {linkedSds && (
            <div className="pt-2 border-t border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-800">
              <div>
                <strong>رقم CAS:</strong>{' '}
                <span dir="ltr" className="font-mono tabular-nums">
                  {linkedSds.casNumber}
                </span>{' '}
                · <strong>المكونات:</strong> {linkedSds.components.join('، ')}
              </div>
              <div>
                <strong>الخطورة (SDS):</strong> {linkedSds.ghsLabels.join(' · ')}
                {linkedSds.phValue ? ` · pH ${linkedSds.phValue}` : ''}
                {linkedSds.flashPoint ? ` · نقطة الوميض ${linkedSds.flashPoint}` : ''}
              </div>
              <div className="sm:col-span-2 bg-white border border-amber-200 rounded-md p-2">
                <strong>توصية صحيفة السلامة (القسم ٤):</strong> {linkedSds.firstAid.eye}
              </div>
            </div>
          )}
        </div>

        {/* First Aid Performed */}
        <div className="border border-sky-300 bg-sky-50/30 rounded-lg p-3.5 space-y-1.5">
          <div className="font-bold text-sm text-[#0284C7]">
            الإسعافات الأولية والإجراءات المنفذة قبل وصول الإسعاف
          </div>
          <p className="text-sm text-slate-900 leading-relaxed whitespace-pre-line">
            {report.actionsTaken}
          </p>
        </div>

        {/* Coordination & Signatures */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
          <div className="border border-slate-200 rounded-lg p-2.5">
            <div className="text-[11px] text-slate-500">حالة الاستجابة</div>
            <div className="font-bold text-slate-900 mt-0.5">
              اتصال 9991: {report.called9999 ? 'نعم' : 'لا'} · الصحة المدرسية:{' '}
              {report.notifiedHealthNurse ? 'نعم' : 'لا'}
            </div>
          </div>
          <div className="border border-slate-200 rounded-lg p-2.5">
            <div className="text-[11px] text-slate-500">فني المختبر المُعدّ</div>
            <div className="font-bold text-slate-900 mt-0.5">
              {report.technicianName}
            </div>
          </div>
          <div className="border border-slate-200 rounded-lg p-2.5">
            <div className="text-[11px] text-slate-500">استلام المسعف / الطبيب</div>
            <div className="text-slate-400 mt-1">الاسم والتوقيع: ......................</div>
          </div>
        </div>
      </div>

      {/* Printable Handover & Incident Report Copyright Footer */}
      <div className="border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-center text-[11px] font-semibold text-slate-700">
        © ٢٠٢٦ الحقوق محفوظة - مختبر التكنولوجيا - مدرسة التجهيز العلمي الخاصة - مسقط
      </div>
    </div>
  );
}

export function EmsHandoverCardModal({
  report,
  linkedSds,
  onClose,
}: EmsHandoverCardModalProps) {
  useEffect(() => {
    if (!report) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onAfterPrint = () => {
      delete document.body.dataset.printMode;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, [report, onClose]);

  if (!report) return null;

  const handlePrintHandover = () => {
    document.body.dataset.printMode = 'handover';
    window.print();
    window.setTimeout(() => {
      delete document.body.dataset.printMode;
    }, 600);
  };

  return (
    <>
      {/* Dedicated Print-Only Handover Root */}
      <div className="print-only-sheet print-handover-root">
        <HandoverSheetBody report={report} linkedSds={linkedSds} />
      </div>

      {/* Screen Preview Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ems-handover-modal-title"
        className="no-print fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-4"
        onClick={onClose}
      >
        <div
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="ems-handover-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                معاينة وطباعة بطاقة التسليم الطبي للإسعاف / المستشفى
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تُسلّم هذه البطاقة لطاقم الإسعاف (9991) أو طبيب الطوارئ مع إرفاق صحيفة SDS إن وُجدت.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrintHandover}
                className="h-10 px-4 rounded-lg bg-[#0284C7] hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>طباعة البطاقة الطبية الآن</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق معاينة بطاقة التسليم الطبي"
                className="h-10 w-10 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>تصميم طباعة نظيف ومضبوط لورقة A4 واحدة</span>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-[#DC2626]">
                <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                9991
              </span>
            </div>
            <HandoverSheetBody report={report} linkedSds={linkedSds} />
          </div>
        </div>
      </div>
    </>
  );
}
