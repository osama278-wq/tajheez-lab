import {
  Activity,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  LayoutGrid,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type { NavTabId } from '../types/labSafety';

interface NavigationRailProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onOpenWallPosterModal: () => void;
  dailyReadinessPercent: number;
  dailyIssuesCount: number;
}

interface NavItemConfig {
  id: NavTabId;
  indexLabel?: string;
  label: string;
  shortLabel: string;
  icon: typeof LayoutGrid;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'الرئيسية ولوحة الطوارئ',
    shortLabel: 'الرئيسية',
    icon: LayoutGrid,
  },
  {
    id: 'triage',
    indexLabel: '١',
    label: 'الفرز السريع والإسعافات',
    shortLabel: '١. الفرز والإسعاف',
    icon: Activity,
  },
  {
    id: 'safety',
    indexLabel: '٢',
    label: 'قواعد السلامة العُمانية',
    shortLabel: '٢. السلامة العُمانية',
    icon: ShieldCheck,
  },
  {
    id: 'msds',
    indexLabel: '٣',
    label: 'مركز صحائف السلامة SDS',
    shortLabel: '٣. صحائف SDS',
    icon: FileSpreadsheet,
  },
  {
    id: 'checklists',
    indexLabel: '٤',
    label: 'الفحص الدوري والانسكابات',
    shortLabel: '٤. الفحص والانسكاب',
    icon: ClipboardCheck,
  },
  {
    id: 'simulator',
    indexLabel: '٥',
    label: 'المحاكي وتقرير الحوادث',
    shortLabel: '٥. المحاكي والتقارير',
    icon: GraduationCap,
  },
];

export function NavigationRail({
  activeTab,
  onSelectTab,
  onOpenWallPosterModal,
  dailyReadinessPercent,
  dailyIssuesCount,
}: NavigationRailProps) {
  return (
    <>
      {/* Mobile & Tablet Horizontal Tab Bar */}
      <nav
        aria-label="التنقل الرئيسي بين أقسام السلامة"
        className="no-print lg:hidden w-full min-w-0 max-w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 overflow-x-auto"
      >
        <div className="flex items-center gap-1 px-3 py-2 w-max">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(item.id)}
                className={`h-10 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0F172A] dark:bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop RTL Right Sidebar Navigation */}
      <aside
        aria-label="القائمة الرئيسية للأقسام الخمسة"
        className="no-print hidden lg:flex lg:flex-col w-[268px] shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-[calc(100vh-4rem)]"
      >
        <div className="p-4 flex-1 flex flex-col justify-between gap-6">
          <div className="space-y-1">
            <div className="px-3 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              الأقسام الرئيسية
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-3 text-right transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0F172A] dark:bg-sky-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate flex-1">
                    {item.indexLabel ? `(${item.indexLabel}) ` : ''}
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live Daily Readiness + Wall Card Action */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 px-2 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              جاهزية المختبر اليومية
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {dailyReadinessPercent}%
              </span>
              <span
                className={`text-xs font-semibold ${
                  dailyIssuesCount > 0
                    ? 'text-[#DC2626] dark:text-red-400'
                    : dailyReadinessPercent === 100
                      ? 'text-[#059669] dark:text-emerald-400'
                      : 'text-[#D97706] dark:text-amber-400'
                }`}
              >
                {dailyIssuesCount > 0
                  ? `${dailyIssuesCount} ملاحظة صيانة`
                  : dailyReadinessPercent === 100
                    ? 'جاهز بالكامل'
                    : 'قيد الاستكمال'}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  dailyIssuesCount > 0
                    ? 'bg-[#DC2626]'
                    : dailyReadinessPercent === 100
                      ? 'bg-[#059669]'
                      : 'bg-[#0284C7]'
                }`}
                style={{ width: `${dailyReadinessPercent}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('checklists')}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
            >
              تحديث الفحص اليومي
            </button>
            <button
              type="button"
              onClick={onOpenWallPosterModal}
              className="w-full h-9 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 text-xs font-semibold text-[#DC2626] dark:text-red-400 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة بطاقة طوارئ الجدار</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
