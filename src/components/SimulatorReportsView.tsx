import { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  Award,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Info,
  Printer,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { CHEMICAL_SDS_LIST } from '../data/chemicalsData';
import {
  INCIDENT_CATEGORIES,
  LAB_TYPES,
  OMAN_GOVERNORATES,
  QUICK_ACTION_SNIPPETS,
  SIMULATOR_SCENARIOS,
} from '../data/simulatorData';
import type {
  ChemicalSds,
  IncidentReportInput,
  IncidentSeverity,
  SavedIncidentReport,
} from '../types/labSafety';
import {
  evaluateSimulatorScore,
  formatTareReportText,
  validateIncidentReport,
} from '../utils/labSafetyLogic';

interface SimulatorReportsViewProps {
  initialMode?: 'simulator' | 'reports';
  prefilledIncidentType?: string;
  customChemicals: ChemicalSds[];
  savedReports: SavedIncidentReport[];
  onSaveIncidentReport: (input: IncidentReportInput) => SavedIncidentReport;
  onDeleteIncidentReport: (id: string) => void;
  onJumpToProtocol: (protocolId: string) => void;
  onJumpToSds: (sdsId: string) => void;
  onOpenHandoverPreview: (report: SavedIncidentReport) => void;
}

const SIMULATOR_STORAGE_KEY = 'oman_lab_shield_simulator_v1';
const TECH_PROFILE_STORAGE_KEY = 'oman_lab_shield_profile_v1';

interface PersistedSimulatorState {
  answers: Record<string, string>;
  bestPercent: number;
}

interface TechnicianQuickProfile {
  schoolName: string;
  governorate: string;
  technicianName: string;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentTimeString(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function loadSimulatorState(): PersistedSimulatorState {
  try {
    const raw = window.localStorage.getItem(SIMULATOR_STORAGE_KEY);
    if (!raw) return { answers: {}, bestPercent: 0 };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        answers:
          parsed.answers && typeof parsed.answers === 'object'
            ? parsed.answers
            : {},
        bestPercent:
          typeof parsed.bestPercent === 'number' ? parsed.bestPercent : 0,
      };
    }
  } catch {
    // ignore invalid storage
  }
  return { answers: {}, bestPercent: 0 };
}

function loadTechProfile(): TechnicianQuickProfile {
  try {
    const raw = window.localStorage.getItem(TECH_PROFILE_STORAGE_KEY);
    if (!raw) {
      return {
        schoolName: '',
        governorate: OMAN_GOVERNORATES[0],
        technicianName: '',
      };
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        schoolName: typeof parsed.schoolName === 'string' ? parsed.schoolName : '',
        governorate:
          typeof parsed.governorate === 'string'
            ? parsed.governorate
            : OMAN_GOVERNORATES[0],
        technicianName:
          typeof parsed.technicianName === 'string' ? parsed.technicianName : '',
      };
    }
  } catch {
    // ignore
  }
  return {
    schoolName: '',
    governorate: OMAN_GOVERNORATES[0],
    technicianName: '',
  };
}

export function SimulatorReportsView({
  initialMode = 'simulator',
  prefilledIncidentType,
  customChemicals,
  savedReports,
  onSaveIncidentReport,
  onDeleteIncidentReport,
  onJumpToProtocol,
  onJumpToSds,
  onOpenHandoverPreview,
}: SimulatorReportsViewProps) {
  const [mode, setMode] = useState<'simulator' | 'reports'>(initialMode);

  // Simulator State (persisted offline in localStorage)
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [simState, setSimState] = useState<PersistedSimulatorState>(
    loadSimulatorState
  );

  const allChemicals = useMemo(
    () => [...customChemicals, ...CHEMICAL_SDS_LIST],
    [customChemicals]
  );

  // Incident Form State (remembers technician school/governorate/name offline)
  const [formState, setFormState] = useState<IncidentReportInput>(() => {
    const profile = loadTechProfile();
    return {
      schoolName: profile.schoolName,
      governorate: profile.governorate,
      labType: LAB_TYPES[0],
      studentNameGrade: '',
      incidentDate: getTodayDateString(),
      incidentTime: getCurrentTimeString(),
      incidentType: prefilledIncidentType || INCIDENT_CATEGORIES[0],
      severity: 'متوسط',
      involvedMaterial: '',
      sdsId: '',
      injuredCount: 1,
      actionsTaken: '',
      tourniquetTime: '',
      laserDetails: '',
      called9999: false,
      notifiedHealthNurse: false,
      technicianName: profile.technicianName,
    };
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitBanner, setSubmitBanner] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draftCopied, setDraftCopied] = useState(false);

  const currentScenario = SIMULATOR_SCENARIOS[scenarioIdx];
  const selectedOptionId = simState.answers[currentScenario.id];
  const selectedOption = currentScenario.options.find(
    (o) => o.id === selectedOptionId
  );

  const simulatorStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let fatalErrors = 0;
    for (const sc of SIMULATOR_SCENARIOS) {
      const choiceId = simState.answers[sc.id];
      if (choiceId) {
        answered += 1;
        const opt = sc.options.find((o) => o.id === choiceId);
        if (opt?.isCorrect) {
          correct += 1;
        } else if (opt?.severityIfWrong === 'fatal') {
          fatalErrors += 1;
        }
      }
    }
    return {
      answered,
      correct,
      fatalErrors,
      total: SIMULATOR_SCENARIOS.length,
      grade: evaluateSimulatorScore(correct, SIMULATOR_SCENARIOS.length),
    };
  }, [simState.answers]);

  // Persist simulator answers + best score offline
  useEffect(() => {
    try {
      window.localStorage.setItem(SIMULATOR_STORAGE_KEY, JSON.stringify(simState));
    } catch {
      // ignore quota
    }
  }, [simState]);

  const handleSelectOption = (optionId: string) => {
    setSimState((prev) => {
      const nextAnswers = { ...prev.answers, [currentScenario.id]: optionId };
      let nextAnswered = 0;
      let nextCorrect = 0;
      for (const sc of SIMULATOR_SCENARIOS) {
        const cId = nextAnswers[sc.id];
        if (cId) {
          nextAnswered += 1;
          if (sc.options.find((o) => o.id === cId)?.isCorrect) nextCorrect += 1;
        }
      }
      const nextPercent =
        nextAnswered === SIMULATOR_SCENARIOS.length
          ? Math.round((nextCorrect / SIMULATOR_SCENARIOS.length) * 100)
          : prev.bestPercent;
      return {
        answers: nextAnswers,
        bestPercent: Math.max(prev.bestPercent, nextPercent),
      };
    });
  };

  const handleResetSimulator = () => {
    setSimState((prev) => ({ answers: {}, bestPercent: prev.bestPercent }));
    setScenarioIdx(0);
  };

  const persistProfileIfPresent = (input: IncidentReportInput) => {
    try {
      window.localStorage.setItem(
        TECH_PROFILE_STORAGE_KEY,
        JSON.stringify({
          schoolName: input.schoolName.trim(),
          governorate: input.governorate,
          technicianName: input.technicianName.trim(),
        })
      );
    } catch {
      // ignore
    }
  };

  const handleSelectSdsChemical = (sdsId: string) => {
    if (!sdsId) {
      setFormState((prev) => ({ ...prev, sdsId: '' }));
      return;
    }
    const chem = allChemicals.find((c) => c.id === sdsId);
    if (!chem) return;
    setFormState((prev) => ({
      ...prev,
      sdsId: chem.id,
      involvedMaterial: `${chem.nameAr} — CAS ${chem.casNumber}`,
    }));
  };

  const handleAppendQuickAction = (snippet: string) => {
    setFormState((prev) => {
      const existing = prev.actionsTaken.trim();
      if (existing.includes(snippet)) return prev;
      return {
        ...prev,
        actionsTaken: existing ? `${existing}؛ ${snippet}.` : `${snippet}.`,
      };
    });
  };

  const buildDraftPreviewReport = (): SavedIncidentReport => ({
    ...formState,
    schoolName: formState.schoolName.trim() || 'المدرسة (مسودة فورية)',
    involvedMaterial: formState.involvedMaterial.trim() || 'غير محدد بعد',
    actionsTaken:
      formState.actionsTaken.trim() || 'الإسعاف الأولي جارٍ في المختبر',
    technicianName: formState.technicianName.trim() || 'فني المختبر المدرسي',
    id: 'draft-preview',
    referenceCode: `TARE-OM-${new Date().getFullYear()}-DRAFT`,
    createdAt: new Date().toISOString(),
  });

  const handleSubmitIncident = (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateIncidentReport(formState);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      setSubmitBanner(null);
      return;
    }

    persistProfileIfPresent(formState);
    const created = onSaveIncidentReport(formState);
    setSubmitBanner(
      `تم حفظ البلاغ محلياً برقم مرجعي (${created.referenceCode}) وهو جاهز للنسخ لنظام طارئ أو الطباعة للإسعاف.`
    );
    setFormState((prev) => ({
      ...prev,
      studentNameGrade: '',
      incidentDate: getTodayDateString(),
      incidentTime: getCurrentTimeString(),
      involvedMaterial: '',
      sdsId: '',
      injuredCount: 1,
      actionsTaken: '',
      tourniquetTime: '',
      laserDetails: '',
      called9999: false,
      notifiedHealthNurse: false,
    }));
  };

  const handleCopyReport = async (report: SavedIncidentReport) => {
    try {
      await navigator.clipboard.writeText(formatTareReportText(report));
      setCopiedId(report.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleCopyDraftForTare = async () => {
    const draft = buildDraftPreviewReport();
    try {
      await navigator.clipboard.writeText(formatTareReportText(draft));
      setDraftCopied(true);
      setTimeout(() => setDraftCopied(false), 2500);
    } catch {
      setDraftCopied(false);
    }
  };

  const progressPercent = Math.round(
    (simulatorStats.answered / simulatorStats.total) * 100
  );

  return (
    <div className="space-y-6">
      {/* Header & Sub-Mode Toggle */}
      <div className="no-print pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#0284C7] dark:text-sky-400">
            القسم (٥) · محاكي الطوارئ وتوليد تقارير طارئ والتسليم الطبي
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            المحاكي التدريبي وتقرير الحوادث (نظام طارئ)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            اختبر جاهزيتك في ٦ حوادث مخبرية واقعية بتصحيح علمي فوري، أو ولّد تقرير طارئ وبطاقة تسليم طبي للإسعاف خلال ثوانٍ.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="التبديل بين المحاكي التدريبي وتقرير الحوادث"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'simulator'}
            onClick={() => setMode('simulator')}
            className={`h-9 px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              mode === 'simulator'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GraduationCap className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">المحاكي التدريبي (6)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'reports'}
            onClick={() => setMode('reports')}
            className={`h-9 px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              mode === 'reports'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">
              تقرير طارئ والتسليم ({savedReports.length})
            </span>
          </button>
        </div>
      </div>

      {/* MODE A: Emergency Decision Simulator */}
      {mode === 'simulator' && (
        <div className="space-y-5">
          {/* Progress & Score Strip */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    السيناريوهات المكتملة
                  </div>
                  <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {simulatorStats.answered} / {simulatorStats.total}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    إجابات صحيحة وآمنة
                  </div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[#059669] dark:text-emerald-400">
                    {simulatorStats.correct} / {simulatorStats.total}
                  </div>
                </div>
                {simState.bestPercent > 0 && (
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      أعلى درجة جاهزية محفوظة
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#0284C7] dark:text-sky-400">
                      {simState.bestPercent}%
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleResetSimulator}
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة الاختبار</span>
              </button>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#0284C7] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Final Readiness Scorecard (when all 6 answered) */}
          {simulatorStats.answered === simulatorStats.total && (
            <section
              data-testid="simulator-final-scorecard"
              aria-label="نتيجة الجاهزية النهائية"
              className={`rounded-xl border-2 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                simulatorStats.grade.tone === 'safe'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-[#059669]'
                  : simulatorStats.grade.tone === 'warning'
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-[#D97706]'
                    : 'bg-red-50/70 dark:bg-red-950/30 border-[#DC2626]'
              }`}
            >
              <div className="flex items-start gap-3">
                <Award
                  className={`w-8 h-8 shrink-0 mt-0.5 ${
                    simulatorStats.grade.tone === 'safe'
                      ? 'text-[#059669]'
                      : simulatorStats.grade.tone === 'warning'
                        ? 'text-[#D97706]'
                        : 'text-[#DC2626]'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    درجة الجاهزية الميدانية النهائية (محفوظة محلياً)
                  </div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                    <span className="font-mono">{simulatorStats.grade.percent}%</span> —{' '}
                    {simulatorStats.grade.label}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 tabular-nums">
                    أجبت بشكل صحيح على {simulatorStats.correct} من أصل {simulatorStats.total} سيناريوهات
                    {simulatorStats.fatalErrors > 0
                      ? ` · تنبيه: تضمنت إجاباتك ${simulatorStats.fatalErrors} قراراً مصنفاً كخطأ قاتل يُرجى مراجعته.`
                      : ' · ممتاز! صفر أخطاء قاتلة في جميع السيناريوهات.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetSimulator}
                className="h-10 px-4 rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                تدريب جديد (إعادة)
              </button>
            </section>
          )}

          {/* Scenario Number Selector (6 scenarios) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {SIMULATOR_SCENARIOS.map((sc, idx) => {
              const chosenId = simState.answers[sc.id];
              const isCorrect =
                chosenId && sc.options.find((o) => o.id === chosenId)?.isCorrect;
              const isCurrent = idx === scenarioIdx;

              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenarioIdx(idx)}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer flex items-center justify-between gap-1.5 text-right ${
                    isCurrent
                      ? 'bg-[#0F172A] dark:bg-sky-600 border-[#0F172A] dark:border-sky-600 text-white'
                      : chosenId
                        ? isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-[#059669] dark:text-emerald-300'
                          : 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-700 text-[#DC2626] dark:text-red-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500'
                  }`}
                >
                  <span className="truncate tabular-nums">سيناريو {idx + 1}</span>
                  {chosenId && (
                    <span className="shrink-0" aria-hidden="true">
                      {isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertOctagon className="w-3.5 h-3.5" />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Scenario Card */}
          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#D97706] dark:text-amber-400">
                  {currentScenario.labContext}
                </span>
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  المرجع: {currentScenario.standardRef}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {currentScenario.title}
              </h2>
              <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                {currentScenario.situation}
              </p>
            </div>

            <div
              className="space-y-2.5"
              role="radiogroup"
              aria-label="اختر الإجراء الإسعافي الفوري"
            >
              {currentScenario.options.map((option, optIdx) => {
                const isPicked = selectedOptionId === option.id;
                const hasAnswered = Boolean(selectedOptionId);

                let btnStyle =
                  'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-[#0284C7] dark:hover:border-sky-400 text-slate-900 dark:text-slate-100';
                if (hasAnswered) {
                  if (option.isCorrect) {
                    btnStyle =
                      'bg-emerald-50 dark:bg-emerald-950/40 border-[#059669] text-emerald-950 dark:text-emerald-100';
                  } else if (isPicked && !option.isCorrect) {
                    btnStyle =
                      'bg-red-50 dark:bg-red-950/40 border-[#DC2626] text-red-950 dark:text-red-100';
                  } else {
                    btnStyle =
                      'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400';
                  }
                }

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isPicked}
                    onClick={() => handleSelectOption(option.id)}
                    className={`w-full text-right p-4 rounded-xl border transition-colors text-sm font-medium leading-relaxed cursor-pointer flex items-start gap-3 ${btnStyle}`}
                  >
                    <span className="w-6 h-6 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 text-slate-700 dark:text-slate-200">
                      {optIdx + 1}
                    </span>
                    <span className="flex-1">{option.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Instant Clinical & Scientific Feedback */}
            {selectedOption && (
              <div
                data-testid="simulator-feedback"
                className={`rounded-xl border p-4 sm:p-5 space-y-3.5 ${
                  selectedOption.isCorrect
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700'
                    : selectedOption.severityIfWrong === 'fatal'
                      ? 'bg-red-50 dark:bg-red-950/35 border-red-300 dark:border-red-700'
                      : 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  {selectedOption.isCorrect ? (
                    <CheckCircle2
                      className="w-5 h-5 text-[#059669] dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertOctagon
                      className={`w-5 h-5 shrink-0 ${
                        selectedOption.severityIfWrong === 'fatal'
                          ? 'text-[#DC2626] dark:text-red-400'
                          : 'text-[#D97706] dark:text-amber-400'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`text-sm font-bold ${
                      selectedOption.isCorrect
                        ? 'text-[#059669] dark:text-emerald-300'
                        : selectedOption.severityIfWrong === 'fatal'
                          ? 'text-[#DC2626] dark:text-red-300'
                          : 'text-[#D97706] dark:text-amber-300'
                    }`}
                  >
                    {selectedOption.isCorrect
                      ? 'استجابة صحيحة وآمنة وفق البروتوكول'
                      : selectedOption.severityIfWrong === 'fatal'
                        ? 'خطأ قاتل يجب تجنبه — مخالف لبروتوكول السلامة!'
                        : 'إجراء غير كافٍ — راجع المعيار المعتمد'}
                  </span>
                </div>

                <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  {selectedOption.feedback}
                </p>

                {/* Scientific Explanation Box */}
                <div className="bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 flex items-start gap-2.5">
                  <Info
                    className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    <span className="font-bold text-slate-900 dark:text-white">
                      التفسير العلمي ({currentScenario.standardRef}):{' '}
                    </span>
                    {currentScenario.scientificKey}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToProtocol(currentScenario.linkedProtocolId)
                      }
                      className="text-xs font-bold text-[#0284C7] dark:text-sky-400 hover:text-sky-800 underline underline-offset-4 cursor-pointer"
                    >
                      فتح البروتوكول الإسعافي الكامل
                    </button>

                    {currentScenario.linkedSdsId && (
                      <button
                        type="button"
                        onClick={() => onJumpToSds(currentScenario.linkedSdsId!)}
                        className="text-xs font-bold text-[#D97706] dark:text-amber-400 hover:text-amber-800 underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>فتح صحيفة SDS للمادة</span>
                      </button>
                    )}
                  </div>

                  {scenarioIdx < SIMULATOR_SCENARIOS.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setScenarioIdx((i) => i + 1)}
                      className="h-9 px-4 rounded-lg bg-[#0F172A] dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                    >
                      السيناريو التالي
                    </button>
                  )}
                </div>
              </div>
            )}
          </article>
        </div>
      )}

      {/* MODE B: Smart Incident Report & EMS Medical Handover Generator (نظام طارئ) */}
      {mode === 'reports' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Rapid Incident Report Form */}
          <form
            onSubmit={handleSubmitIncident}
            noValidate
            className="no-print xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
          >
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  مولّد تقرير الحادث (نظام طارئ) وبطاقة التسليم الطبي
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  نموذج سريع يعمل دون إنترنت؛ يُحفظ اسم المدرسة والفني تلقائياً لتعبئة الحادث في ثوانٍ.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormState((prev) => ({
                    ...prev,
                    incidentDate: getTodayDateString(),
                    incidentTime: getCurrentTimeString(),
                  }))
                }
                className="h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Clock className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                <span>تحديث للوقت الآن</span>
              </button>
            </div>

            {submitBanner && (
              <div
                role="status"
                className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 rounded-lg p-3.5 text-sm font-semibold text-[#059669] dark:text-emerald-300 flex items-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{submitBanner}</span>
              </div>
            )}

            {/* Section 1: Student/Patient + School/Lab */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="inc-student"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  اسم الطالب / المصاب والصف الدراسي
                </label>
                <input
                  id="inc-student"
                  type="text"
                  value={formState.studentNameGrade ?? ''}
                  onChange={(e) =>
                    setFormState({ ...formState, studentNameGrade: e.target.value })
                  }
                  placeholder="مثال: أحمد بن سعيد البلوشي — الصف الحادي عشر / ٢ (أو اتركه فارغاً للانسكابات دون مصابين)"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-school"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  اسم المدرسة *
                </label>
                <input
                  id="inc-school"
                  type="text"
                  value={formState.schoolName}
                  onChange={(e) =>
                    setFormState({ ...formState, schoolName: e.target.value })
                  }
                  placeholder="مثال: مدرسة جابر بن زيد للتعليم الأساسي"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
                {formErrors.schoolName && (
                  <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                    {formErrors.schoolName}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-gov"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  المحافظة التعليمية *
                </label>
                <select
                  id="inc-gov"
                  value={formState.governorate}
                  onChange={(e) =>
                    setFormState({ ...formState, governorate: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                >
                  {OMAN_GOVERNORATES.map((gov) => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-lab"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  المختبر (كيمياء / فيزياء / أحياء) *
                </label>
                <select
                  id="inc-lab"
                  value={formState.labType}
                  onChange={(e) =>
                    setFormState({ ...formState, labType: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                >
                  {LAB_TYPES.map((lab) => (
                    <option key={lab} value={lab}>
                      {lab}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-type"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  نوع الحادث *
                </label>
                <select
                  id="inc-type"
                  value={formState.incidentType}
                  onChange={(e) =>
                    setFormState({ ...formState, incidentType: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                >
                  {INCIDENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-date"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  تاريخ الحادث *
                </label>
                <input
                  id="inc-date"
                  type="date"
                  value={formState.incidentDate}
                  onChange={(e) =>
                    setFormState({ ...formState, incidentDate: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                {formErrors.incidentDate && (
                  <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                    {formErrors.incidentDate}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-time"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  وقت الحادث *
                </label>
                <input
                  id="inc-time"
                  type="time"
                  value={formState.incidentTime}
                  onChange={(e) =>
                    setFormState({ ...formState, incidentTime: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-severity"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  مستوى الخطورة *
                </label>
                <select
                  id="inc-severity"
                  value={formState.severity}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      severity: e.target.value as IncidentSeverity,
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="بسيط">بسيط (تم التعامل داخل المختبر)</option>
                  <option value="متوسط">متوسط (استدعى الممرض المدرسي/الإدارة)</option>
                  <option value="طارئ حرج">طارئ حرج (استدعى 9999 أو الإخلاء)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-injured"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  عدد المصابين *
                </label>
                <input
                  id="inc-injured"
                  type="number"
                  min={0}
                  value={formState.injuredCount}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      injuredCount: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                {formErrors.injuredCount && (
                  <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                    {formErrors.injuredCount}
                  </p>
                )}
              </div>
            </div>

            {/* Section 2: Causative Material with Built-in MSDS Quick Selector */}
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="inc-sds-picker"
                  className="block text-xs font-bold text-[#0284C7] dark:text-sky-400"
                >
                  اختيار سريع من قائمة MSDS / SDS المدمجة (يُرفق بيانات SDS تلقائياً في بطاقة الإسعاف)
                </label>
                <select
                  id="inc-sds-picker"
                  value={formState.sdsId ?? ''}
                  onChange={(e) => handleSelectSdsChemical(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="">
                    — اختر مادة كيميائية من MSDS (أو اكتب يدوياً بالأسفل) —
                  </option>
                  <optgroup label="منتجات شركة إنتاج (INTAJ LLC — نزوى)">
                    {allChemicals
                      .filter((c) => c.isIntaj)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameAr} (CAS {c.casNumber}) — غسل {c.washMinutes} د
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="كيماويات المختبر المدرسي والمضافة محلياً">
                    {allChemicals
                      .filter((c) => !c.isIntaj)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameAr} (CAS {c.casNumber})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inc-material"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  المادة الكيميائية أو الجهاز/الأداة المسببة *
                </label>
                <input
                  id="inc-material"
                  type="text"
                  value={formState.involvedMaterial}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      involvedMaterial: e.target.value,
                    })
                  }
                  placeholder="مثال: INTAJ WZZ-910L / هيدروكسيد الصوديوم / موقد بنسن / مصدر 240V"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
                {formErrors.involvedMaterial && (
                  <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                    {formErrors.involvedMaterial}
                  </p>
                )}
              </div>
            </div>

            {/* Section 3: First Aid Actions + 1-Click Quick Templates */}
            <div className="space-y-2">
              <label
                htmlFor="inc-actions"
                className="block text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                الإجراء الإسعافي والوقائي المنفذ *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ACTION_SNIPPETS.map((snippet, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAppendQuickAction(snippet)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-[#0284C7] dark:hover:border-sky-400 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                  >
                    + {snippet}
                  </button>
                ))}
              </div>
              <textarea
                id="inc-actions"
                rows={3}
                value={formState.actionsTaken}
                onChange={(e) =>
                  setFormState({ ...formState, actionsTaken: e.target.value })
                }
                placeholder="وثّق الخطوات المنفذة بالتفصيل (مدة الغسل، التبريد، الفصل الكهربائي، احتواء الانسكاب)..."
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              {formErrors.actionsTaken && (
                <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                  {formErrors.actionsTaken}
                </p>
              )}
            </div>

            {/* Section 4: Critical EMS Handover Fields (Tourniquet & Laser) */}
            <div className="bg-red-50/40 dark:bg-red-950/20 border border-red-200 dark:border-red-900/60 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#DC2626] dark:text-red-400">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>بيانات التسليم الطبي الحرجة (تُعبّأ عند وجود رباط ضاغط أو إصابة ليزر)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="inc-tourniquet"
                      className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      وقت وضع الرباط الضاغط (Tourniquet)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setFormState({
                          ...formState,
                          tourniquetTime: getCurrentTimeString(),
                        })
                      }
                      className="text-[11px] font-bold text-[#DC2626] dark:text-red-400 underline underline-offset-2 cursor-pointer"
                    >
                      تثبيت الآن
                    </button>
                  </div>
                  <input
                    id="inc-tourniquet"
                    type="time"
                    value={formState.tourniquetTime ?? ''}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        tourniquetTime: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inc-laser"
                    className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    بيانات الليزر / UV (الفئة، الطول الموجي، القدرة)
                  </label>
                  <input
                    id="inc-laser"
                    type="text"
                    value={formState.laserDetails ?? ''}
                    onChange={(e) =>
                      setFormState({ ...formState, laserDetails: e.target.value })
                    }
                    placeholder="مثال: ليزر Class 3B · 532nm · 50mW"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
              </div>
            </div>

            {/* Section 5: Technician & 9999 Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-1">
                <label
                  htmlFor="inc-tech"
                  className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  اسم فني المختبر المعدّ للتقرير *
                </label>
                <input
                  id="inc-tech"
                  type="text"
                  value={formState.technicianName}
                  onChange={(e) =>
                    setFormState({ ...formState, technicianName: e.target.value })
                  }
                  placeholder="الاسم الثلاثي لفني المختبر"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
                {formErrors.technicianName && (
                  <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                    {formErrors.technicianName}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 pb-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.called9999}
                    onChange={(e) =>
                      setFormState({ ...formState, called9999: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#DC2626]"
                  />
                  <span>تم الاتصال بالدفاع المدني والإسعاف (9999)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.notifiedHealthNurse}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        notifiedHealthNurse: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#0284C7]"
                  />
                  <span>تم إبلاغ الصحة المدرسية / الممرض المدرسي</span>
                </label>
              </div>
            </div>

            {/* Primary Actions Bar */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDraftForTare}
                  className="h-10 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {draftCopied ? (
                    <>
                      <Check className="w-4 h-4 text-[#059669]" />
                      <span className="text-[#059669]">تم النسخ لنظام طارئ</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="w-4 h-4 text-[#0284C7]" />
                      <span>نسخ التقرير لنظام طارئ</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenHandoverPreview(buildDraftPreviewReport())}
                  className="h-10 px-3.5 rounded-lg bg-[#0284C7] hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>طباعة بطاقة تسليم للإسعاف/المستشفى</span>
                </button>
              </div>

              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
              >
                حفظ التقرير وتوليد مرجع طارئ
              </button>
            </div>
          </form>

          {/* Saved Incident Reports Log (Offline LocalStorage) */}
          <section className="xl:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                سجل البلاغات المحفوظة محلياً ({savedReports.length})
              </h2>
            </div>

            {savedReports.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-sm text-slate-600 dark:text-slate-400">
                لا توجد بلاغات مسجلة حتى الآن. استخدم النموذج المجاور لتوثيق أول حادث مخبري.
              </div>
            ) : (
              <div className="space-y-3">
                {savedReports.map((report) => (
                  <article
                    key={report.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono tabular-nums font-bold text-[#0284C7] dark:text-sky-400">
                          {report.referenceCode}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                          {report.incidentType} · {report.schoolName}
                        </h3>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {report.governorate} · {report.labType} ·{' '}
                          <span className="font-mono tabular-nums">
                            {report.incidentDate} {report.incidentTime}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          report.severity === 'طارئ حرج'
                            ? 'text-[#DC2626] dark:text-red-400'
                            : report.severity === 'متوسط'
                              ? 'text-[#D97706] dark:text-amber-400'
                              : 'text-[#059669] dark:text-emerald-400'
                        }`}
                      >
                        {report.severity}
                      </span>
                    </div>

                    {report.studentNameGrade && (
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          المصاب / الطالب:{' '}
                        </span>
                        {report.studentNameGrade}
                      </p>
                    )}

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        المادة/الأداة:{' '}
                      </span>
                      {report.involvedMaterial}
                    </p>

                    {(report.tourniquetTime || report.laserDetails) && (
                      <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-lg px-3 py-2 text-xs font-semibold text-red-900 dark:text-red-200 space-y-0.5">
                        {report.tourniquetTime && (
                          <div>
                            وقت الرباط الضاغط (Tourniquet):{' '}
                            <span className="font-mono tabular-nums font-bold">
                              {report.tourniquetTime}
                            </span>
                          </div>
                        )}
                        {report.laserDetails && (
                          <div>بيانات الليزر: {report.laserDetails}</div>
                        )}
                      </div>
                    )}

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {report.actionsTaken}
                    </p>

                    <div className="no-print pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyReport(report)}
                          className="h-8 px-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === report.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#059669]" />
                              <span className="text-[#059669]">تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <ClipboardCopy className="w-3.5 h-3.5" />
                              <span>نسخ لنظام طارئ</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenHandoverPreview(report)}
                          className="h-8 px-2.5 rounded-md border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-xs font-semibold text-[#0284C7] dark:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>بطاقة الإسعاف</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteIncidentReport(report.id)}
                        aria-label={`حذف البلاغ ${report.referenceCode}`}
                        className="h-8 px-2 rounded-md text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
