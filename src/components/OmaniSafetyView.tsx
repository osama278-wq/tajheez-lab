import { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Layers,
  RotateCcw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  ENGINEERING_SPECIFICATIONS,
  FIRE_EXTINGUISHERS,
  FIRST_AID_KIT_MANDATORY,
  FIRST_AID_KIT_PROHIBITED,
  GHS_INTERACTIVE_GUIDE,
  OMANI_REGULATORY_FRAMEWORK,
  OMANI_SAFETY_RULES,
  STORAGE_GROUPS,
} from '../data/safetyRulesData';
import type {
  EngineeringSpecRow,
  GhsHazardType,
  StorageGroupId,
} from '../types/labSafety';
import {
  calculateFirstAidKitCompliance,
  evaluateStorageCompatibility,
} from '../utils/labSafetyLogic';
import { GhsPictogram } from './GhsPictogram';
import { Nfpa704InteractiveDiamond } from './Nfpa704InteractiveDiamond';

interface OmaniSafetyViewProps {
  highlightedRuleId?: string;
}

type SafetySubView = 'framework' | 'engineering' | 'storage' | 'firstaid-kit';

const FIRST_AID_KIT_STORAGE_KEY = 'oman_lab_shield_firstaid_kit_v1';

function loadFirstAidKitState(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(FIRST_AID_KIT_STORAGE_KEY);
    if (!raw) return { 'kit-gloves': true, 'kit-cpr-barrier': true, 'kit-saline': true };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Fallback
  }
  return { 'kit-gloves': true, 'kit-cpr-barrier': true, 'kit-saline': true };
}

const DOMAIN_FILTERS: { id: 'all' | EngineeringSpecRow['domain']; label: string }[] = [
  { id: 'all', label: 'جميع التجهيزات (5)' },
  { id: 'detection', label: 'أنظمة الكشف' },
  { id: 'fire', label: 'مكافحة الحريق' },
  { id: 'ventilation', label: 'التهوية' },
  { id: 'rescue', label: 'الإنقاذ' },
  { id: 'evacuation', label: 'الإخلاء' },
];

export function OmaniSafetyView({ highlightedRuleId }: OmaniSafetyViewProps) {
  const [subView, setSubView] = useState<SafetySubView>('framework');
  const [selectedEntityId, setSelectedEntityId] = useState<string>(
    OMANI_REGULATORY_FRAMEWORK[0].id
  );
  const [engDomainFilter, setEngDomainFilter] = useState<
    'all' | EngineeringSpecRow['domain']
  >('all');
  const [groupA, setGroupA] = useState<StorageGroupId>('acids');
  const [groupB, setGroupB] = useState<StorageGroupId>('bases');
  const [selectedGhs, setSelectedGhs] = useState<GhsHazardType>('corrosive');
  const [kitChecks, setKitChecks] = useState<Record<string, boolean>>(
    loadFirstAidKitState
  );

  // Sync subView if user navigated from Global Search to a specific section
  useEffect(() => {
    if (!highlightedRuleId) return;
    if (highlightedRuleId.startsWith('eng-')) {
      setSubView('engineering');
    } else if (highlightedRuleId.startsWith('kit-')) {
      setSubView('firstaid-kit');
    } else if (highlightedRuleId.startsWith('reg-')) {
      setSubView('framework');
      setSelectedEntityId(highlightedRuleId);
    } else {
      setSubView('framework');
    }
  }, [highlightedRuleId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        FIRST_AID_KIT_STORAGE_KEY,
        JSON.stringify(kitChecks)
      );
    } catch {
      // Ignore quota errors
    }
  }, [kitChecks]);

  const compatibility = useMemo(
    () => evaluateStorageCompatibility(groupA, groupB),
    [groupA, groupB]
  );

  const filteredEngineering = useMemo(
    () =>
      engDomainFilter === 'all'
        ? ENGINEERING_SPECIFICATIONS
        : ENGINEERING_SPECIFICATIONS.filter((r) => r.domain === engDomainFilter),
    [engDomainFilter]
  );

  const activeGhsInfo =
    GHS_INTERACTIVE_GUIDE.find((g) => g.type === selectedGhs) ??
    GHS_INTERACTIVE_GUIDE[0];

  const kitCompliance = useMemo(
    () => calculateFirstAidKitCompliance(kitChecks),
    [kitChecks]
  );

  const getToneText = (tone: 'emergency' | 'warning' | 'safe' | 'medical') => {
    switch (tone) {
      case 'emergency':
        return 'text-[#DC2626]';
      case 'warning':
        return 'text-[#D97706]';
      case 'safe':
        return 'text-[#059669]';
      case 'medical':
        return 'text-[#0284C7]';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <div className="text-xs font-semibold text-[#059669] dark:text-emerald-400">
            القسم (٢) · وزارة التربية والتعليم · هيئة الدفاع المدني والإسعاف · ANSI Z308.1-2021 Class B
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            قواعد السلامة العُمانية وتجهيزات المختبر
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            الإطار التنظيمي والرقمي في سلطنة عُمان، المواصفات الهندسية للمختبر، دليل التخزين الآمن (GHS / NFPA 704)، ومدقق صيدلية الإسعافات الأولية.
          </p>
        </div>

        {/* 4-Section Sub-view Switcher */}
        <div
          role="tablist"
          aria-label="أقسام قواعد السلامة العُمانية والتجهيزات"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'framework'}
            onClick={() => setSubView('framework')}
            className={`h-9 px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subView === 'framework'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>الإطار التنظيمي والرقمي</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subView === 'engineering'}
            onClick={() => setSubView('engineering')}
            className={`h-9 px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subView === 'engineering'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>المواصفات الهندسية والتجهيزات</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subView === 'storage'}
            onClick={() => setSubView('storage')}
            className={`h-9 px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subView === 'storage'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>التخزين الآمن ورموز GHS / NFPA</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subView === 'firstaid-kit'}
            onClick={() => setSubView('firstaid-kit')}
            className={`h-9 px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subView === 'firstaid-kit'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>مدقق صيدلية الإسعافات</span>
            <span className="font-mono tabular-nums text-[11px] text-[#059669] dark:text-emerald-400 font-bold">
              ({kitCompliance.percent}%)
            </span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SUB-VIEW 1: الإطار التنظيمي والرقمي في عُمان + قواعد السلامة المعتمدة   */}
      {/* ===================================================================== */}
      {subView === 'framework' && (
        <div className="space-y-6">
          <section aria-labelledby="oman-framework-heading" className="space-y-4">
            <div>
              <h2
                id="oman-framework-heading"
                className="text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                ١. الإطار التنظيمي والرقمي لسلامة المختبرات في سلطنة عُمان
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                انقر على أي جهة أو منصة رقمية لعرض المهام والمسؤوليات والإجراء المطلوب من فني المختبر المدرسي.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {OMANI_REGULATORY_FRAMEWORK.map((entity) => {
                const isExpanded = selectedEntityId === entity.id;
                return (
                  <article
                    key={entity.id}
                    className={`bg-white dark:bg-slate-900 border rounded-xl p-5 flex flex-col justify-between gap-3 transition-colors ${
                      isExpanded
                        ? 'border-[#0284C7] dark:border-sky-500 ring-1 ring-[#0284C7]'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="text-xs font-bold flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className={getToneText(entity.tone)}>
                          {entity.roleTag}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {entity.cadenceOrChannel}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {entity.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {entity.summary}
                      </p>

                      {isExpanded && (
                        <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                          <ul className="space-y-1.5 text-xs text-slate-800 dark:text-slate-200 list-disc list-inside leading-relaxed">
                            {entity.responsibilities.map((resp, idx) => (
                              <li key={idx}>{resp}</li>
                            ))}
                          </ul>
                          <div className="bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-900/60 rounded-lg p-3 text-xs text-slate-800 dark:text-slate-200">
                            <strong className="text-[#059669] dark:text-emerald-400">
                              دور فني المختبر:{' '}
                            </strong>
                            {entity.technicianAction}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSelectedEntityId(isExpanded ? '' : entity.id)
                      }
                      aria-expanded={isExpanded}
                      className="text-xs font-bold text-[#0284C7] dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 self-start cursor-pointer pt-1"
                    >
                      {isExpanded ? 'إخفاء التفاصيل' : 'عرض المهام ودور الفني ←'}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Omani MOE Core Safety Rules */}
          <section aria-labelledby="moe-rules-heading" className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h2 id="moe-rules-heading" className="text-lg font-bold text-slate-900 dark:text-slate-100">
              الضوابط التشغيلية المعتمدة داخل المختبر المدرسي
            </h2>
            <div className="space-y-4">
              {OMANI_SAFETY_RULES.map((rule) => {
                const isHighlighted = highlightedRuleId === rule.id;
                return (
                  <article
                    key={rule.id}
                    className={`bg-white dark:bg-slate-900 border rounded-xl p-5 space-y-4 ${
                      isHighlighted
                        ? 'border-[#0284C7] dark:border-sky-500 ring-2 ring-[#0284C7]/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <div className="text-xs font-semibold text-[#059669] dark:text-emerald-400">
                          {rule.sectionLabel}
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                          {rule.title}
                        </h3>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {rule.omanStandardRef}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-lg p-4 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#059669] dark:text-emerald-400">
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>الإجراءات الصحيحة والمعتمدة</span>
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 list-disc list-inside leading-relaxed">
                          {rule.correctPractice.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-lg p-4 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#DC2626] dark:text-red-400">
                          <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>مخالفات ومحظورات داخل المختبر</span>
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-red-950 dark:text-red-100 list-disc list-inside leading-relaxed">
                          {rule.prohibitedPractice.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-VIEW 2: المواصفات الهندسية وتجهيزات المختبر + طفايات الحريق        */}
      {/* ===================================================================== */}
      {subView === 'engineering' && (
        <div className="space-y-6">
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  ٢. المواصفات الهندسية وتجهيزات المختبر المدرسي في عُمان
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  جدول مرجعي تفاعلي للاشتراطات القياسية المعتمدة من وزارة التربية والتعليم وهيئة الدفاع المدني والإسعاف.
                </p>
              </div>
            </div>

            {/* Domain Filter Strip */}
            <div
              role="group"
              aria-label="تصفية المواصفات الهندسية حسب المجال"
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit max-w-full"
            >
              {DOMAIN_FILTERS.map((df) => (
                <button
                  key={df.id}
                  type="button"
                  onClick={() => setEngDomainFilter(df.id)}
                  className={`h-8 px-3 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    engDomainFilter === df.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {df.label}
                </button>
              ))}
            </div>

            {/* Interactive Visual Engineering Table (Desktop) + Stacked Cards (Mobile) */}
            <div className="hidden md:block overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3.5 w-36">المجال الهندسي</th>
                    <th className="px-4 py-3.5 w-60">التجهيز والمعيار القياسي</th>
                    <th className="px-4 py-3.5">المواصفة والتفصيل الحرج</th>
                    <th className="px-4 py-3.5 w-56">معيار التحقق الميداني</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
                  {filteredEngineering.map((row) => (
                    <tr key={row.id} className="bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                      <td className="px-4 py-4">
                        <span className={`font-bold ${getToneText(row.tone)}`}>
                          {row.domainLabel}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {row.equipmentTitle}
                      </td>
                      <td className="px-4 py-4 space-y-1.5">
                        <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                          {row.standardSpec}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          <strong className="text-slate-900 dark:text-slate-100">ملاحظة هندسية: </strong>
                          {row.criticalDetail}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-[#059669] dark:text-emerald-400 leading-relaxed">
                        {row.verificationCheck}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Engineering Cards */}
            <div className="md:hidden space-y-3">
              {filteredEngineering.map((row) => (
                <article
                  key={row.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5"
                >
                  <div className={`text-xs font-bold ${getToneText(row.tone)}`}>
                    {row.domainLabel}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {row.equipmentTitle}
                  </h3>
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                    {row.standardSpec}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong className="text-slate-900 dark:text-slate-100">ملاحظة: </strong>
                    {row.criticalDetail}
                  </p>
                  <div className="text-xs font-semibold text-[#059669] dark:text-emerald-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    التحقق: {row.verificationCheck}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Fire Extinguishers Matrix + PASS Rule */}
          <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              دليل وسائل مكافحة الحريق المعتمدة داخل المختبر
            </h2>
            <div className="bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
              <Flame className="w-5 h-5 text-[#D97706] dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-bold">قاعدة PASS لاستخدام الطفاية:</span>{' '}
                اسحب مسمار الأمان — وجّه الخرطوم نحو قاعدة اللهب — اضغط المقبض — حرّك يميناً ويساراً مع إبقاء ظهرك باتجاه مخرج الطوارئ.
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FIRE_EXTINGUISHERS.map((ext) => (
                <article
                  key={ext.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {ext.name}
                    </h3>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 shrink-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: ext.bandHex }}
                        aria-hidden="true"
                      />
                      <span>{ext.bandColor}</span>
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs sm:text-sm">
                    <div>
                      <div className="text-xs font-bold text-[#059669] dark:text-emerald-400 mb-1">
                        يصلح لإطفاء:
                      </div>
                      <ul className="list-disc list-inside text-slate-700 dark:text-slate-300 space-y-1">
                        {ext.suitableFor.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#DC2626] dark:text-red-400 mb-1">
                        يُمنع استخدامه في:
                      </div>
                      <ul className="list-disc list-inside text-red-950 dark:text-red-200 space-y-1">
                        {ext.notSuitableFor.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                      {ext.labUsageNote}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-VIEW 3: دليل التخزين الآمن ورموز الخطر (GHS + NFPA 704)           */}
      {/* ===================================================================== */}
      {subView === 'storage' && (
        <div className="space-y-6">
          {/* Core Storage Separation Rules + Interactive Compatibility Checker */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Layers className="w-6 h-6 text-[#0284C7] dark:text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  ٣. دليل التخزين الآمن وفاحص التوافق الكيميائي
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  القاعدة الذهبية: التخزين حسب التوافق الكيميائي لا الترتيب الأبجدي —{' '}
                  <strong className="text-slate-900 dark:text-slate-100">فصل الأحماض عن القواعد</strong>، و
                  <strong className="text-slate-900 dark:text-slate-100">فصل المؤكسدات عن المواد القابلة للاشتعال</strong>، وعزل المتفاعلات مع الماء تحت زيت البارافين.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="storage-group-a"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  المجموعة الكيميائية الأولى
                </label>
                <select
                  id="storage-group-a"
                  value={groupA}
                  onChange={(e) => setGroupA(e.target.value as StorageGroupId)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0284C7]"
                >
                  {STORAGE_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label} ({g.examples})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="storage-group-b"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                >
                  المجموعة الكيميائية الثانية
                </label>
                <select
                  id="storage-group-b"
                  value={groupB}
                  onChange={(e) => setGroupB(e.target.value as StorageGroupId)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0284C7]"
                >
                  {STORAGE_GROUPS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label} ({g.examples})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              data-testid="compatibility-result"
              className={`rounded-xl border p-5 space-y-2 ${
                compatibility.level === 'incompatible'
                  ? 'bg-red-50 dark:bg-red-950/35 border-red-300 dark:border-red-800'
                  : compatibility.level === 'caution'
                    ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800'
                    : 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {compatibility.level === 'incompatible' && (
                  <AlertOctagon className="w-5 h-5 text-[#DC2626] dark:text-red-400 shrink-0" aria-hidden="true" />
                )}
                {compatibility.level === 'caution' && (
                  <AlertTriangle className="w-5 h-5 text-[#D97706] dark:text-amber-400 shrink-0" aria-hidden="true" />
                )}
                {compatibility.level === 'compatible' && (
                  <ShieldCheck className="w-5 h-5 text-[#059669] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                )}
                <h3
                  className={`text-base font-bold ${
                    compatibility.level === 'incompatible'
                      ? 'text-[#DC2626] dark:text-red-400'
                      : compatibility.level === 'caution'
                        ? 'text-[#D97706] dark:text-amber-400'
                        : 'text-[#059669] dark:text-emerald-400'
                  }`}
                >
                  {compatibility.title}
                </h3>
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {compatibility.explanation}
              </p>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 pt-1">
                المرجع الوقائي: {compatibility.omanRuleRef}
              </div>
            </div>
          </section>

          {/* Interactive GHS Pictograms Guide */}
          <section
            aria-labelledby="ghs-guide-heading"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div>
              <div className="text-xs font-bold text-[#D97706] dark:text-amber-400">
                النظام العالمي الموحّد لتصنيف ووسم الكيماويات · GHS
              </div>
              <h3 id="ghs-guide-heading" className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                الدليل التفاعلي لرموز الخطر GHS
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                اختر أي رمز لعرض دلالته وأمثلة المختبر وقاعدة السلامة الأساسية المرتبطة به.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {GHS_INTERACTIVE_GUIDE.map((entry) => {
                const isSelected = selectedGhs === entry.type;
                return (
                  <button
                    key={entry.type}
                    type="button"
                    onClick={() => setSelectedGhs(entry.type)}
                    aria-pressed={isSelected}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-2 text-center cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-red-50/70 dark:bg-red-950/35 border-[#DC2626] ring-1 ring-[#DC2626]'
                        : 'bg-slate-50/60 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    <GhsPictogram type={entry.type} size={46} />
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                      {entry.titleAr.split(' (')[0]}
                    </span>
                    <span dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {entry.code}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-2 flex justify-center">
                <GhsPictogram type={activeGhsInfo.type} size={64} />
              </div>
              <div className="md:col-span-10 space-y-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 dark:text-slate-100 text-base">
                    {activeGhsInfo.titleAr}
                  </span>
                  <span dir="ltr" className="font-mono text-xs font-bold text-[#DC2626] dark:text-red-400">
                    {activeGhsInfo.code}
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeGhsInfo.meaning}
                </p>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <strong className="text-slate-900 dark:text-slate-100">أمثلة في المختبر: </strong>
                  {activeGhsInfo.labExamples}
                </div>
                <div className="text-xs font-semibold text-[#059669] dark:text-emerald-400">
                  قاعدة السلامة: {activeGhsInfo.keyRule}
                </div>
              </div>
            </div>
          </section>

          {/* Interactive NFPA 704 Diamond */}
          <Nfpa704InteractiveDiamond />
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUB-VIEW 4: مدقق صيدلية الإسعافات الأولية (ANSI Z308.1-2021 Class B)   */}
      {/* ===================================================================== */}
      {subView === 'firstaid-kit' && (
        <div className="space-y-6">
          {/* Compliance Header Bar */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-[#0284C7] dark:text-sky-400">
                  ٤. مدقق صيدلية الإسعافات الأولية · ANSI/ISEA Z308.1-2021 Class B + CLEAPSS
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  التحقق الميداني من المحتويات الإلزامية والممنوعات في صيدلية المختبر
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  ضع علامة صح أمام كل بند متوفر وساري الصلاحية داخل الحقيبة (يُحفظ تلقائياً).
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-left">
                  <div className="text-xs text-slate-500 dark:text-slate-400">نسبة المطابقة</div>
                  <div
                    data-testid="kit-compliance-percent"
                    className="text-2xl font-bold font-mono tabular-nums text-[#059669] dark:text-emerald-400"
                  >
                    {kitCompliance.percent}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setKitChecks({})}
                  className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تصفير الجرد</span>
                </button>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  kitCompliance.percent === 100 ? 'bg-[#059669]' : 'bg-[#0284C7]'
                }`}
                style={{ width: `${kitCompliance.percent}%` }}
              />
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              متوفر ومطابق:{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {kitCompliance.checked}
              </strong>{' '}
              من أصل{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {kitCompliance.total}
              </strong>{' '}
              بند إلزامي
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Mandatory ANSI Class B Items Checklist */}
            <section
              aria-labelledby="kit-mandatory-heading"
              className="lg:col-span-7 space-y-3"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#059669] dark:text-emerald-400" aria-hidden="true" />
                <h3
                  id="kit-mandatory-heading"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  المحتويات الإلزامية في صيدلية المختبر (ANSI Class B)
                </h3>
              </div>

              <div className="space-y-2.5">
                {FIRST_AID_KIT_MANDATORY.map((item) => {
                  const checked = Boolean(kitChecks[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setKitChecks((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                      aria-pressed={checked}
                      className={`w-full text-right p-4 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                        checked
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          checked
                            ? 'bg-[#059669] border-[#059669] text-white'
                            : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-600 text-transparent'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="space-y-1 flex-1">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </div>
                        <div className="text-xs font-semibold text-[#0284C7] dark:text-sky-400">
                          المواصفة: {item.spec}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {item.purpose}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Prohibited Items Red Alert Box */}
            <section
              aria-labelledby="kit-prohibited-heading"
              className="lg:col-span-5 bg-red-50 dark:bg-red-950/35 border-2 border-[#DC2626] rounded-xl p-5 space-y-4"
            >
              <div className="flex items-start gap-2.5 pb-3 border-b border-red-200 dark:border-red-900/60">
                <AlertOctagon
                  className="w-6 h-6 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-bold text-red-800 dark:text-red-300">
                    قائمة حمراء · CLEAPSS &amp; وزارة التربية
                  </div>
                  <h3
                    id="kit-prohibited-heading"
                    className="text-base font-bold text-[#DC2626] dark:text-red-400 mt-0.5"
                  >
                    ممنوع وضعها في صيدلية المختبر المدرسي
                  </h3>
                </div>
              </div>

              <ul className="space-y-3">
                {FIRST_AID_KIT_PROHIBITED.map((item) => (
                  <li
                    key={item.id}
                    className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 rounded-lg p-3.5 space-y-1"
                  >
                    <div className="text-sm font-bold text-[#DC2626] dark:text-red-400">
                      ✕ {item.title}
                    </div>
                    <p className="text-xs text-red-950 dark:text-red-200 leading-relaxed">
                      {item.reason}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
