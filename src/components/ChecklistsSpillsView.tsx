import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Biohazard,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  FlaskConical,
  RotateCcw,
  Scissors,
  Shield,
  Thermometer,
} from 'lucide-react';
import {
  CHECKLIST_TEMPLATES,
  SPILL_PROTOCOLS,
} from '../data/checklistsAndSpillsData';
import type {
  ChecklistFrequency,
  ChecklistItemStatus,
  ChecklistStateRecord,
} from '../types/labSafety';
import { calculateChecklistReadiness } from '../utils/labSafetyLogic';

interface ChecklistsSpillsViewProps {
  initialMode?: 'checklists' | 'spills';
  selectedSpillId: string;
  onSelectSpillId: (id: string) => void;
  checklistRecords: Record<string, ChecklistStateRecord>;
  onUpdateChecklistItem: (
    itemId: string,
    status: ChecklistItemStatus,
    note?: string
  ) => void;
  onResetFrequencyChecklist: (frequency: ChecklistFrequency) => void;
  onLogSpillIncident: (spillTitle: string) => void;
}

const FREQUENCIES: {
  id: ChecklistFrequency;
  label: string;
  subtitle: string;
}[] = [
  { id: 'daily', label: 'فحص يومي', subtitle: 'الغاز، التهوية، الطاولات، الخزائن' },
  { id: 'monthly', label: 'فحص شهري', subtitle: 'الطفايات، غسيل العين، الصيدلية' },
  {
    id: 'term-annual',
    label: 'فحص فصلي وسنوي',
    subtitle: 'السجل وMSDS، الدفاع المدني، الإخلاء',
  },
];

const SPILL_ICONS: Record<string, typeof FlaskConical> = {
  'acid-spill': FlaskConical,
  'base-spill': Droplets,
  'mercury-spill': Thermometer,
  'biological-spill': Biohazard,
  'broken-glass-spill': Scissors,
};

export function ChecklistsSpillsView({
  initialMode = 'checklists',
  selectedSpillId,
  onSelectSpillId,
  checklistRecords,
  onUpdateChecklistItem,
  onResetFrequencyChecklist,
  onLogSpillIncident,
}: ChecklistsSpillsViewProps) {
  const [mode, setMode] = useState<'checklists' | 'spills'>(initialMode);
  const [frequency, setFrequency] = useState<ChecklistFrequency>('daily');
  const [completedSpillSteps, setCompletedSpillSteps] = useState<
    Record<string, boolean>
  >({});

  const activeItems = useMemo(
    () => CHECKLIST_TEMPLATES.filter((item) => item.frequency === frequency),
    [frequency]
  );

  const readiness = useMemo(
    () => calculateChecklistReadiness(checklistRecords, frequency),
    [checklistRecords, frequency]
  );

  const overallReadiness = useMemo(
    () => calculateChecklistReadiness(checklistRecords),
    [checklistRecords]
  );

  const frequencySummaries = useMemo(
    () => ({
      daily: calculateChecklistReadiness(checklistRecords, 'daily'),
      monthly: calculateChecklistReadiness(checklistRecords, 'monthly'),
      'term-annual': calculateChecklistReadiness(checklistRecords, 'term-annual'),
    }),
    [checklistRecords]
  );

  const activeSpill =
    SPILL_PROTOCOLS.find((s) => s.id === selectedSpillId) ?? SPILL_PROTOCOLS[0];

  const toggleSpillStep = (spillId: string, idx: number) => {
    const key = `${spillId}-${idx}`;
    setCompletedSpillSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetActiveSpillSteps = () => {
    setCompletedSpillSteps((prev) => {
      const next = { ...prev };
      activeSpill.steps.forEach((_, idx) => {
        delete next[`${activeSpill.id}-${idx}`];
      });
      return next;
    });
  };

  const completedSpillCount = activeSpill.steps.filter(
    (_, idx) => completedSpillSteps[`${activeSpill.id}-${idx}`]
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Sub-Mode Toggle */}
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#D97706] dark:text-amber-400">
            القسم (٤) · الفحص الوقائي الدوري ومعالج الانسكابات التفاعلي
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            الفحص الدوري ومعالج الانسكابات الكيميائية والبيولوجية
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            نفّذ قوائم الفحص اليومي والشهري والفصلي/السنوي بحفظ تلقائي فوري، أو استخدم معالج الانسكابات للوصول للخطوات الدقيقة.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="التبديل بين الفحص الدوري ومعالج الانسكابات"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'checklists'}
            onClick={() => setMode('checklists')}
            className={`h-9 px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              mode === 'checklists'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            <span>قوائم الفحص الدوري</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'spills'}
            onClick={() => setMode('spills')}
            className={`h-9 px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              mode === 'spills'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
            <span>معالج الانسكابات (5 أنواع)</span>
          </button>
        </div>
      </div>

      {/* Mode A: Periodic Inspection Checklists */}
      {mode === 'checklists' && (
        <div className="space-y-5">
          {/* 3-Period Interactive Frequency Cards */}
          <div
            role="tablist"
            aria-label="اختيار دورية الفحص الدوري"
            className="grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            {FREQUENCIES.map((freq) => {
              const isSelected = frequency === freq.id;
              const sum = frequencySummaries[freq.id];
              return (
                <button
                  key={freq.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFrequency(freq.id)}
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                    isSelected
                      ? 'bg-[#0F172A] dark:bg-sky-600 border-[#0F172A] dark:border-sky-500 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{freq.label}</span>
                    <span
                      className={`font-mono tabular-nums text-xs font-bold ${
                        isSelected
                          ? 'text-emerald-200'
                          : sum.readinessPercent === 100
                            ? 'text-[#059669] dark:text-emerald-400'
                            : 'text-[#0284C7] dark:text-sky-400'
                      }`}
                    >
                      {sum.readinessPercent}% ({sum.passed}/{sum.total})
                    </span>
                  </div>
                  <p
                    className={`text-xs ${
                      isSelected ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {freq.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Summary Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                الإنجاز الإجمالي لجميع القوائم:{' '}
                <strong className="font-mono text-slate-900 dark:text-slate-100">
                  {overallReadiness.readinessPercent}%
                </strong>{' '}
                (<span className="font-mono">{overallReadiness.passed}</span>/
                <span className="font-mono">{overallReadiness.total}</span> بند · حفظ تلقائي في المتصفح)
              </div>

              <button
                type="button"
                onClick={() => onResetFrequencyChecklist(frequency)}
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 w-fit cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تصفير قائمة الفترة الحالية</span>
              </button>
            </div>

            {/* Readiness Numbers Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">نسبة إنجاز الفترة</div>
                <div
                  data-testid="checklist-readiness-percent"
                  className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5"
                >
                  {readiness.readinessPercent}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">بنود سليمة</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-[#059669] dark:text-emerald-400 mt-0.5">
                  {readiness.passed}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">تحتاج صيانة / إبلاغ</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-[#DC2626] dark:text-red-400 mt-0.5">
                  {readiness.issues}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">لم تُفحص بعد</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-600 dark:text-slate-400 mt-0.5">
                  {readiness.pending}
                </div>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  readiness.criticalIssuesCount > 0
                    ? 'bg-[#DC2626]'
                    : readiness.readinessPercent === 100
                      ? 'bg-[#059669]'
                      : 'bg-[#0284C7]'
                }`}
                style={{ width: `${readiness.readinessPercent}%` }}
              />
            </div>

            {readiness.criticalIssuesCount > 0 && (
              <div className="bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-800 rounded-lg p-3 text-xs font-semibold text-[#DC2626] dark:text-red-300 flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  يوجد <span className="font-mono">{readiness.criticalIssuesCount}</span> بند سلامة حرج يحتاج صيانة فورية قبل السماح بدخول الطلبة للمختبر.
                </span>
              </div>
            )}
          </div>

          {/* Checklist Items List */}
          <div className="space-y-3">
            {activeItems.map((item) => {
              const rec = checklistRecords[item.id] ?? {
                status: 'pending' as ChecklistItemStatus,
                note: '',
              };

              return (
                <div
                  key={item.id}
                  data-checklist-id={item.id}
                  className={`bg-white dark:bg-slate-900 border rounded-xl p-4 sm:p-5 space-y-3 transition-colors ${
                    rec.status === 'pass'
                      ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/30 dark:bg-emerald-950/25'
                      : rec.status === 'issue'
                        ? 'border-red-300 dark:border-red-700 bg-red-50/30 dark:bg-red-950/25'
                        : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {item.category}
                        </span>
                        {item.critical && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-[#DC2626] dark:text-red-400">
                              بند سلامة حرج
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        معيار التحقق: {item.verificationCriteria}
                      </p>
                    </div>

                    {/* Pass / Issue Action Buttons */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-pressed={rec.status === 'pass'}
                        aria-label={`تأكيد سلامة: ${item.title}`}
                        onClick={() =>
                          onUpdateChecklistItem(
                            item.id,
                            rec.status === 'pass' ? 'pending' : 'pass',
                            rec.note
                          )
                        }
                        className={`h-10 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          rec.status === 'pass'
                            ? 'bg-[#059669] text-white'
                            : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#059669] hover:text-[#059669]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>سليم وجاهز</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={rec.status === 'issue'}
                        aria-label={`تسجيل عطل أو ملاحظة: ${item.title}`}
                        onClick={() =>
                          onUpdateChecklistItem(
                            item.id,
                            rec.status === 'issue' ? 'pending' : 'issue',
                            rec.note
                          )
                        }
                        className={`h-10 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          rec.status === 'issue'
                            ? 'bg-[#DC2626] text-white'
                            : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#DC2626] hover:text-[#DC2626]'
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                        <span>يحتاج صيانة</span>
                      </button>
                    </div>
                  </div>

                  {/* Note field when issue flagged */}
                  {rec.status === 'issue' && (
                    <div className="pt-2 border-t border-red-200/70 dark:border-red-900/60">
                      <label
                        htmlFor={`note-${item.id}`}
                        className="block text-xs font-semibold text-red-900 dark:text-red-300 mb-1"
                      >
                        وصف العطل أو الإجراء المطلوب لرفع طلب الصيانة
                      </label>
                      <input
                        id={`note-${item.id}`}
                        type="text"
                        value={rec.note}
                        onChange={(e) =>
                          onUpdateChecklistItem(item.id, 'issue', e.target.value)
                        }
                        placeholder="مثال: ضعف ضغط الماء في نافورة غسل العين — تم إبلاغ إدارة المدرسة..."
                        className="w-full h-9 px-3 rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode B: Chemical & Biological Spill Wizard (5 Spill Types) */}
      {mode === 'spills' && (
        <div className="space-y-5">
          {/* 5-Type Horizontal Quick Selector */}
          <div
            role="tablist"
            aria-label="اختيار نوع الانسكاب المخبري"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5"
          >
            {SPILL_PROTOCOLS.map((spill) => {
              const Icon = SPILL_ICONS[spill.id] ?? FlaskConical;
              const isSelected = spill.id === activeSpill.id;
              return (
                <button
                  key={spill.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectSpillId(spill.id)}
                  className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-[#0F172A] dark:bg-sky-600 border-[#0F172A] dark:border-sky-500 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isSelected
                        ? 'text-amber-300'
                        : spill.tone === 'emergency'
                          ? 'text-[#DC2626] dark:text-red-400'
                          : 'text-[#D97706] dark:text-amber-400'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">
                      {spill.shortLabel}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        isSelected ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {spill.tone === 'emergency' ? 'استجابة حرجة' : 'احتواء منظم'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Spill Protocol Detail */}
          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#D97706] dark:text-amber-400">
                  معالج الانسكابات التفاعلي · {activeSpill.shortLabel}
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {activeSpill.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  <strong className="text-slate-800 dark:text-slate-200">نطاق العزل والإخلاء: </strong>
                  {activeSpill.evacuationRadius}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLogSpillIncident(activeSpill.title)}
                className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                توثيق الانسكاب في نظام طارئ
              </button>
            </div>

            {/* Surface-Only Critical Alert (Acids / Bases) */}
            {activeSpill.surfaceOnlyAlert && (
              <div className="bg-[#DC2626] text-white rounded-xl p-4 flex items-start gap-3">
                <AlertOctagon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm font-bold leading-relaxed">
                  {activeSpill.surfaceOnlyAlert}
                </p>
              </div>
            )}

            {/* Neutralizer & PPE Strip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4 space-y-1.5">
                <div className="text-xs font-bold text-[#D97706] dark:text-amber-400">
                  المادة المعادِلة أو المطهر أو الأدوات المعتمدة
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                  {activeSpill.neutralizerOrAbsorbent}
                </p>
              </div>

              <div className="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#059669] dark:text-emerald-400">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>الوقاية الشخصية قبل الاقتراب</span>
                </div>
                <ul className="text-xs text-slate-800 dark:text-slate-200 list-disc list-inside space-y-1">
                  {activeSpill.ppe.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Interactive Step-by-Step Containment Checklist */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  خطوات الاحتواء والتنظيف الآمن (انقر لتعليم الخطوات المنفّذة)
                </h3>
                <div className="flex items-center gap-2 text-xs tabular-nums">
                  <span className="font-bold text-[#059669] dark:text-emerald-400">
                    <span className="font-mono">
                      {completedSpillCount}/{activeSpill.steps.length}
                    </span>{' '}
                    منفّذة
                  </span>
                  {completedSpillCount > 0 && (
                    <button
                      type="button"
                      onClick={resetActiveSpillSteps}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
                    >
                      تصفير
                    </button>
                  )}
                </div>
              </div>

              <ol className="space-y-2.5">
                {activeSpill.steps.map((step, idx) => {
                  const isDone = Boolean(
                    completedSpillSteps[`${activeSpill.id}-${idx}`]
                  );
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => toggleSpillStep(activeSpill.id, idx)}
                        aria-pressed={isDone}
                        className={`w-full text-right flex items-start gap-3 p-3.5 rounded-lg border text-sm leading-relaxed transition-colors cursor-pointer ${
                          isDone
                            ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-md text-xs font-bold font-mono tabular-nums inline-flex items-center justify-center shrink-0 mt-0.5 ${
                            isDone
                              ? 'bg-[#059669] text-white'
                              : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className={isDone ? 'line-through' : ''}>
                          {step}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Prohibitions */}
            <div className="bg-red-50 dark:bg-red-950/35 border-2 border-[#DC2626] rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#DC2626] dark:text-red-400">
                <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>محظورات قاتلة أثناء التعامل مع هذا الانسكاب</span>
              </div>
              <ul className="text-sm text-red-950 dark:text-red-100 list-disc list-inside space-y-1.5 leading-relaxed">
                {activeSpill.prohibitions.map((p, idx) => (
                  <li key={idx} className="font-semibold">
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            {/* Safe Disposal */}
            <div className="text-sm text-slate-700 dark:text-slate-300 pt-3 border-t border-slate-200 dark:border-slate-800">
              <span className="font-bold text-slate-900 dark:text-slate-100">
                التخلص الآمن من المخلفات:{' '}
              </span>
              {activeSpill.disposalMethod}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
