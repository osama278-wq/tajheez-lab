import {
  ArrowLeft,
  Droplets,
  Eye,
  FileSpreadsheet,
  Flame,
  FlaskConical,
  GraduationCap,
  Printer,
  Scissors,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { FIRST_AID_PROTOCOLS } from '../data/protocolsData';
import type { FirstAidProtocol, NavTabId } from '../types/labSafety';
import type { ReadinessSummary } from '../utils/labSafetyLogic';

interface DashboardViewProps {
  onSelectProtocol: (protocol: FirstAidProtocol) => void;
  onSelectTab: (tab: NavTabId) => void;
  dailyReadiness: ReadinessSummary;
  savedReportsCount: number;
  totalChemicalsCount: number;
  onOpenEmergencyModal: () => void;
  onOpenWallPosterModal: () => void;
}

const INCIDENT_ICON_MAP: Record<string, typeof Eye> = {
  'eye-chemical-splash': Eye,
  'chemical-skin-burn': Droplets,
  'thermal-burn': Flame,
  'electrical-shock': Zap,
  'glassware-cut': Scissors,
  'chemical-spill-quick': FlaskConical,
};

function getCardAccentStyles(tone: FirstAidProtocol['tone']) {
  switch (tone) {
    case 'emergency':
      return {
        border:
          'border-red-200 dark:border-red-900/60 hover:border-[#DC2626] dark:hover:border-red-500',
        iconBox: 'bg-red-50 dark:bg-red-950/60 text-[#DC2626] dark:text-red-400',
        actionText: 'text-[#DC2626] dark:text-red-400',
        urgencyText: 'text-red-700 dark:text-red-300',
      };
    case 'warning':
      return {
        border:
          'border-amber-200 dark:border-amber-900/60 hover:border-[#D97706] dark:hover:border-amber-500',
        iconBox:
          'bg-amber-50 dark:bg-amber-950/60 text-[#D97706] dark:text-amber-400',
        actionText: 'text-[#D97706] dark:text-amber-400',
        urgencyText: 'text-amber-800 dark:text-amber-300',
      };
    case 'medical':
      return {
        border:
          'border-sky-200 dark:border-sky-900/60 hover:border-[#0284C7] dark:hover:border-sky-500',
        iconBox: 'bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-400',
        actionText: 'text-[#0284C7] dark:text-sky-400',
        urgencyText: 'text-sky-800 dark:text-sky-300',
      };
    case 'safe':
      return {
        border:
          'border-emerald-200 dark:border-emerald-900/60 hover:border-[#059669] dark:hover:border-emerald-500',
        iconBox:
          'bg-emerald-50 dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-400',
        actionText: 'text-[#059669] dark:text-emerald-400',
        urgencyText: 'text-emerald-800 dark:text-emerald-300',
      };
  }
}

export function DashboardView({
  onSelectProtocol,
  onSelectTab,
  dailyReadiness,
  savedReportsCount,
  totalChemicalsCount,
  onOpenEmergencyModal,
  onOpenWallPosterModal,
}: DashboardViewProps) {
  const topSixIncidents = FIRST_AID_PROTOCOLS.filter((p) => p.isTopSix);

  return (
    <div className="space-y-8">
      {/* Focused Hero Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            منصة فني المختبر المدرسي · سلطنة عُمان · الطوارئ والسلامة الوقائية
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            لوحة الوصول الفوري للحوادث المخبرية
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            اختر نوع الإصابة أو الطارئ أدناه لفتح بروتوكول الإسعاف الأولي والمؤقت الزمني والمحظورات القاتلة في نقرة واحدة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400 shrink-0">
          <div>
            <span className="text-slate-500 dark:text-slate-400">
              الدفاع المدني والإسعاف:{' '}
            </span>
            <button
              type="button"
              onClick={onOpenEmergencyModal}
              className="font-mono font-bold text-[#DC2626] dark:text-red-400 underline underline-offset-4 cursor-pointer"
            >
              9991
            </button>
          </div>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            |
          </span>
          <button
            type="button"
            onClick={onOpenWallPosterModal}
            className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-sky-400 hover:underline underline-offset-4 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>طباعة بطاقة الطوارئ الجدارية</span>
          </button>
        </div>
      </section>

      {/* Dominant Focal Anchor: Top 6 Most Common Lab Incidents */}
      <section aria-labelledby="top-six-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="top-six-heading"
              className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              أكثر ٦ حوادث مخبرية شيوعاً — استجابة فورية
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              مرتبة بوضوح لوني عالي التباين لسرعة القرار في حالات التوتر
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('triage')}
            className="text-xs sm:text-sm font-semibold text-[#0284C7] dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>جميع بروتوكولات الفرز</span>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {topSixIncidents.map((incident) => {
            const Icon = INCIDENT_ICON_MAP[incident.id] ?? FlaskConical;
            const styles = getCardAccentStyles(incident.tone);

            return (
              <button
                key={incident.id}
                type="button"
                onClick={() => onSelectProtocol(incident)}
                className={`group text-right bg-white dark:bg-slate-900 border ${styles.border} rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer focus-visible:ring-2 focus-visible:ring-[#0284C7]`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`w-11 h-11 rounded-lg ${styles.iconBox} inline-flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {incident.categoryLabel}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-slate-950 dark:group-hover:text-white">
                      {incident.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {incident.subtitle}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${styles.urgencyText}`}>
                    {incident.urgencyWindow}
                  </span>
                  <span
                    className={`text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${styles.actionText}`}
                  >
                    <span>
                      {incident.isSpillRedirect ? 'معالج الانسكاب' : 'فتح البروتوكول'}
                    </span>
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Readiness & Quick Access Strip */}
      <section aria-labelledby="readiness-strip-heading" className="space-y-4">
        <h2
          id="readiness-strip-heading"
          className="text-base font-bold text-slate-900 dark:text-slate-100"
        >
          حالة الجاهزية الوقائية وأدوات العمل اليومية
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              جاهزية الفحص اليومي
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {dailyReadiness.readinessPercent}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                ({dailyReadiness.passed}/{dailyReadiness.total} بند سليم)
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('checklists')}
              className="text-xs font-semibold text-[#059669] dark:text-emerald-400 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer self-start"
            >
              <span>استكمال قائمة الفحص</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('msds')}
            className="text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                مركز صحائف السلامة
              </span>
              <FileSpreadsheet
                className="w-4 h-4 text-[#D97706] dark:text-amber-400"
                aria-hidden="true"
              />
            </div>
            <div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                <span className="font-mono">{totalChemicalsCount}</span> صحيفة سلامة SDS
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                تضم 7 منتجات INTAJ LLC (نزوى) ووضع الطوارئ ومؤقت الغسل
              </p>
            </div>
            <span className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 inline-flex items-center gap-1">
              <span>تصفح صحائف SDS</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('safety')}
            className="text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                معايير وزارة التربية
              </span>
              <ShieldCheck
                className="w-4 h-4 text-[#059669] dark:text-emerald-400"
                aria-hidden="true"
              />
            </div>
            <div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                السلامة العُمانية وNFPA
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                عتاد وطارئ، المواصفات الهندسية، وصيدلية ANSI Class B
              </p>
            </div>
            <span className="text-xs font-semibold text-[#059669] dark:text-emerald-400 inline-flex items-center gap-1">
              <span>قواعد السلامة العُمانية</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('simulator')}
            className="text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                التدريب والتوثيق
              </span>
              <GraduationCap
                className="w-4 h-4 text-[#0284C7] dark:text-sky-400"
                aria-hidden="true"
              />
            </div>
            <div>
              <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                المحاكي وسجل طارئ
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
                6 سيناريوهات تدريبية · {savedReportsCount} بلاغ مسجل
              </p>
            </div>
            <span className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 inline-flex items-center gap-1">
              <span>بدء التدريب أو التبليغ</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      </section>

      {/* Color-Coding Legend */}
      <section
        aria-label="دليل الترميز اللوني في المنصة"
        className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400"
      >
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          الترميز اللوني للسلامة:
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626]" aria-hidden="true" />
          <span>أحمر: طوارئ حرجة ومحظورات قاتلة</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" aria-hidden="true" />
          <span>كهرماني: تحذيرات كيميائية وانسكابات</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#059669]" aria-hidden="true" />
          <span>أخضر: إجراءات صحيحة وجاهزية</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#0284C7]" aria-hidden="true" />
          <span>أزرق طبي: محطات الغسل والإسعاف</span>
        </span>
      </section>
    </div>
  );
}
