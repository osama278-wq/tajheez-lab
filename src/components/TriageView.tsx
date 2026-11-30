import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Biohazard,
  CheckCircle2,
  Droplets,
  FileText,
  FlaskConical,
  PhoneCall,
  ShieldAlert,
  Siren,
  Wrench,
} from 'lucide-react';
import { FIRST_AID_PROTOCOLS } from '../data/protocolsData';
import type { ProtocolCategory } from '../types/labSafety';
import { groupClinicalProtocolsByCategory } from '../utils/labSafetyLogic';
import { TriageActionTools } from './TriageActionTools';

interface TriageViewProps {
  selectedProtocolId: string;
  onSelectProtocolId: (id: string) => void;
  washMinutesOverride?: 15 | 30;
  washOverrideKey?: number;
  exceptionsModalOpen: boolean;
  onOpenExceptionsModal: () => void;
  onCloseExceptionsModal: () => void;
  onOpenSpillWizard: (spillId?: string) => void;
  onOpenEmergencyModal: () => void;
  onLogIncidentForProtocol: (incidentType: string) => void;
}

const CATEGORY_META: {
  id: ProtocolCategory;
  title: string;
  shortDesc: string;
  icon: typeof FlaskConical;
  accentText: string;
}[] = [
  {
    id: 'chemical',
    title: 'إصابات كيميائية',
    shortDesc: 'العين، الجلد، الغازات السامة، والابتلاع',
    icon: FlaskConical,
    accentText: 'text-[#D97706]',
  },
  {
    id: 'physical',
    title: 'إصابات فيزيائية وميكانيكية',
    shortDesc: 'الحروق، الكهرباء، الزجاج، اختراق العين، الليزر/UV',
    icon: Wrench,
    accentText: 'text-[#0284C7]',
  },
  {
    id: 'biological',
    title: 'إصابات بيولوجية',
    shortDesc: 'الوخز بالإبر والأدوات الحادة والمزارع البكتيرية',
    icon: Biohazard,
    accentText: 'text-[#059669]',
  },
];

export function TriageView({
  selectedProtocolId,
  onSelectProtocolId,
  washMinutesOverride,
  washOverrideKey,
  exceptionsModalOpen,
  onOpenExceptionsModal,
  onCloseExceptionsModal,
  onOpenSpillWizard,
  onOpenEmergencyModal,
  onLogIncidentForProtocol,
}: TriageViewProps) {
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => groupClinicalProtocolsByCategory(), []);

  const activeProtocol =
    FIRST_AID_PROTOCOLS.find(
      (p) => p.id === selectedProtocolId && !p.isSpillRedirect
    ) ?? grouped.chemical[0];

  const [activeCategory, setActiveCategory] = useState<ProtocolCategory>(
    activeProtocol.category
  );

  // Keep activeCategory synchronized whenever activeProtocol changes externally (e.g. Dashboard or Global Search)
  const effectiveCategory =
    activeProtocol.category !== activeCategory &&
    grouped[activeProtocol.category].some((p) => p.id === selectedProtocolId)
      ? activeProtocol.category
      : activeCategory;

  const visibleProtocols = grouped[effectiveCategory];

  const handleSwitchCategory = (cat: ProtocolCategory) => {
    setActiveCategory(cat);
    const firstInCat = grouped[cat][0];
    if (firstInCat) {
      onSelectProtocolId(firstInCat.id);
    }
  };

  const toggleStep = (stepId: string) => {
    setCompletedSteps((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const resetProtocolSteps = () => {
    const next = { ...completedSteps };
    for (const s of activeProtocol.immediateSteps) {
      delete next[s.id];
    }
    setCompletedSteps(next);
  };

  const checkedCount = activeProtocol.immediateSteps.filter(
    (s) => completedSteps[s.id]
  ).length;
  const totalSteps = activeProtocol.immediateSteps.length;

  return (
    <div className="space-y-6">
      {/* Header & International Evidence Reference */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
            القسم (١) · مرجع طبي تفاعلي وفق AHA/ARC 2024 · OSHA · ANSI/ISEA Z358.1 · NIOSH · CLEAPSS · WHO
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            الفرز السريع والإسعافات الأولية المخبرية
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onLogIncidentForProtocol(activeProtocol.title)}
            className="h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#0284C7] dark:text-sky-400" aria-hidden="true" />
            <span>توثيق الحادث في طارئ</span>
          </button>
        </div>
      </div>

      {/* Live Action Tools Dock (Eyewash Timer, Thermal Timer, CPR Metronome, Special Exceptions Modal) */}
      <TriageActionTools
        recommendedTool={activeProtocol.recommendedTool}
        recommendedPresetMinutes={activeProtocol.recommendedPresetMinutes}
        washMinutesOverride={washMinutesOverride}
        washOverrideKey={washOverrideKey}
        exceptionsModalOpen={exceptionsModalOpen}
        onOpenExceptionsModal={onOpenExceptionsModal}
        onCloseExceptionsModal={onCloseExceptionsModal}
      />

      {/* 3 Clinical Category Selector Tabs */}
      <div
        role="tablist"
        aria-label="تصنيف الإصابات المخبرية إلى ٣ فئات"
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        {CATEGORY_META.map((cat) => {
          const Icon = cat.icon;
          const isSelected = effectiveCategory === cat.id;
          const count = grouped[cat.id].length;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSwitchCategory(cat.id)}
              className={`text-right p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                isSelected
                  ? 'bg-[#0F172A] dark:bg-sky-600 border-[#0F172A] dark:border-sky-500 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100'
              }`}
            >
              <Icon
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  isSelected ? 'text-white' : cat.accentText
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{cat.title}</span>
                  <span
                    className={`text-xs font-mono tabular-nums font-bold ${
                      isSelected ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    ({count})
                  </span>
                </div>
                <p
                  className={`text-xs mt-1 ${
                    isSelected ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {cat.shortDesc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Split Workspace: Category Injury Cards + 4-Section Clinical Protocol */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Injury Cards Selector Column */}
        <div
          className="lg:col-span-4 space-y-2.5"
          aria-label="بطاقات الإصابات ضمن الفئة المختارة"
        >
          {visibleProtocols.map((proto) => {
            const isSelected = proto.id === activeProtocol.id;
            const toneColor =
              proto.tone === 'emergency'
                ? 'text-[#DC2626]'
                : proto.tone === 'warning'
                  ? 'text-[#D97706]'
                  : proto.tone === 'medical'
                    ? 'text-[#0284C7]'
                    : 'text-[#059669]';

            return (
              <button
                key={proto.id}
                type="button"
                onClick={() => onSelectProtocolId(proto.id)}
                aria-pressed={isSelected}
                className={`w-full text-right p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-sky-50 dark:bg-sky-950/40 border-[#0284C7] dark:border-sky-500 ring-1 ring-[#0284C7] text-slate-900 dark:text-slate-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-bold leading-snug">
                    {proto.title}
                  </span>
                </div>
                <div className={`text-xs font-semibold ${toneColor}`}>
                  {proto.urgencyWindow}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {proto.standardsRef}
                </div>
              </button>
            );
          })}

          {/* Quick Jump to Chemical Spill Wizard from Chemical Category */}
          {effectiveCategory === 'chemical' && (
            <button
              type="button"
              onClick={() => onOpenSpillWizard('acid-spill')}
              className="w-full text-right p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-50 dark:hover:bg-amber-950/50 text-xs font-bold text-[#D97706] dark:text-amber-400 cursor-pointer transition-colors"
            >
              هل يوجد انسكاب كيميائي؟ افتح معالج الانسكابات التفصيلي ←
            </button>
          )}
        </div>

        {/* Active Clinical Protocol Card (4 Mandatory High-Clarity Sections) */}
        <article className="lg:col-span-8 space-y-5">
          {/* Protocol Title & Reference Header */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span className="text-[#0284C7] dark:text-sky-400 font-bold">
                {activeProtocol.categoryLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeProtocol.standardsRef}</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {activeProtocol.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeProtocol.subtitle}
            </p>
            {(activeProtocol.id === 'chemical-skin-burn' ||
              activeProtocol.id === 'toxic-gas-inhalation' ||
              activeProtocol.id === 'eye-chemical-splash') && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenExceptionsModal}
                  className="text-xs font-bold text-[#DC2626] dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 underline underline-offset-4 cursor-pointer"
                >
                  عرض بروتوكول الاستثناءات الكيميائية الخاصة (HF / الفينول / الفوسفور الأبيض / قيم IDLH)
                </button>
              </div>
            )}
          </div>

          {/* SECTION 1: أولاً — تأمين المشهد وحماية المُسعف (RAMP / Scene Safety) */}
          <section
            aria-labelledby="section-1-ramp"
            className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-xl p-5 sm:p-6 space-y-3"
          >
            <div className="flex items-center gap-2.5">
              <ShieldAlert
                className="w-5 h-5 text-[#D97706] dark:text-amber-400 shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="text-xs font-bold text-[#D97706] dark:text-amber-400">
                  أولاً · RAMP / Scene Safety
                </div>
                <h3
                  id="section-1-ramp"
                  className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  تأمين المشهد وحماية المُسعف
                </h3>
              </div>
            </div>

            <p className="text-sm font-semibold text-amber-950 dark:text-amber-100 leading-relaxed">
              {activeProtocol.sceneSafetyRamp.summary}
            </p>

            <ul className="space-y-2 text-sm text-slate-800 dark:text-slate-200 list-disc list-inside leading-relaxed">
              {activeProtocol.sceneSafetyRamp.checklist.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>

          {/* SECTION 2: ثانياً — خطوات التدخل المرتبة زمنياً (Step-by-Step) */}
          <section
            aria-labelledby="section-2-steps"
            className="bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2
                  className="w-5 h-5 text-[#059669] dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-bold text-[#059669] dark:text-emerald-400">
                    ثانياً · Step-by-Step Intervention
                  </div>
                  <h3
                    id="section-2-steps"
                    className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100"
                  >
                    خطوات التدخل المرتبة زمنياً
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="font-mono tabular-nums font-bold text-[#059669] dark:text-emerald-400">
                  {checkedCount}/{totalSteps} منفّذة
                </span>
                {checkedCount > 0 && (
                  <button
                    type="button"
                    onClick={resetProtocolSteps}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
                  >
                    تصفير
                  </button>
                )}
              </div>
            </div>

            <ol className="space-y-3">
              {activeProtocol.immediateSteps.map((step, index) => {
                const isDone = Boolean(completedSteps[step.id]);
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => toggleStep(step.id)}
                      aria-pressed={isDone}
                      className={`w-full text-right p-4 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer ${
                        isDone
                          ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-700'
                          : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md text-xs font-bold font-mono tabular-nums inline-flex items-center justify-center shrink-0 mt-0.5 ${
                          isDone
                            ? 'bg-[#059669] text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-sm font-bold ${
                              isDone
                                ? 'text-emerald-950 dark:text-emerald-200 line-through'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {step.title}
                          </span>
                          <span className="text-xs font-mono tabular-nums font-semibold text-[#0284C7] dark:text-sky-400">
                            {step.timeTag}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                          {step.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Optional Thermal Burn Grades 1, 2, 3 Classification Matrix */}
            {activeProtocol.burnGrades && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  تصنيف درجات الحروق الحرارية (درجة ١، ٢، ٣)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {activeProtocol.burnGrades.map((bg) => (
                    <div
                      key={bg.grade}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-1.5"
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {bg.grade}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {bg.appearance}
                      </p>
                      <p className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 leading-relaxed pt-1 border-t border-slate-200/70 dark:border-slate-700">
                        {bg.action}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Medical Wash Station Note */}
            <div className="bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0284C7] dark:text-sky-400">
                <Droplets className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {activeProtocol.washStationGuidance.title} —{' '}
                  {activeProtocol.washStationGuidance.stationType}
                </span>
              </div>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
                {activeProtocol.washStationGuidance.instructions.map(
                  (inst, idx) => (
                    <li key={idx}>{inst}</li>
                  )
                )}
              </ul>
            </div>
          </section>

          {/* SECTION 3: ثالثاً — صندوق تحذيري أحمر: محظورات قاتلة يجب تجنبها */}
          <section
            aria-labelledby="section-3-prohibitions"
            className="bg-red-50 dark:bg-red-950/35 border-2 border-[#DC2626] rounded-xl p-5 sm:p-6 space-y-3"
          >
            <div className="flex items-center gap-2.5">
              <AlertOctagon
                className="w-6 h-6 text-[#DC2626] dark:text-red-400 shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="text-xs font-bold text-red-800 dark:text-red-300">
                  ثالثاً · تحذير حرج
                </div>
                <h3
                  id="section-3-prohibitions"
                  className="text-base sm:text-lg font-bold text-[#DC2626] dark:text-red-400"
                >
                  محظورات قاتلة يجب تجنبها
                </h3>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-red-950 dark:text-red-100 list-disc list-inside leading-relaxed">
              {activeProtocol.fatalProhibitions.map((rule, idx) => (
                <li key={idx} className="font-semibold">
                  {rule}
                </li>
              ))}
            </ul>
          </section>

          {/* SECTION 4: رابعاً — معايير النقل الفوري للمستشفى (Red Alert Banner) */}
          <section
            aria-labelledby="section-4-hospital"
            className="bg-[#DC2626] text-white rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Siren className="w-6 h-6 text-white shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold text-red-100">
                    رابعاً · معايير النقل الفوري للمستشفى (Red Alert)
                  </div>
                  <h3
                    id="section-4-hospital"
                    className="text-base sm:text-lg font-bold mt-0.5"
                  >
                    {activeProtocol.hospitalTransferBanner.urgencyHeadline}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenEmergencyModal}
                className="h-10 px-4 rounded-lg bg-white hover:bg-red-50 text-[#DC2626] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>اتصال 9999 · نظام طارئ</span>
              </button>
            </div>

            <ul className="space-y-2 text-sm text-red-50 list-disc list-inside leading-relaxed">
              {activeProtocol.hospitalTransferBanner.criteria.map((c, idx) => (
                <li key={idx} className="font-medium">
                  {c}
                </li>
              ))}
            </ul>
          </section>
        </article>
      </div>
    </div>
  );
}
