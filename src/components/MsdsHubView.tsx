import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Clock,
  Eye,
  FilePlus2,
  Flame,
  Search,
  Shield,
  Siren,
  Trash2,
  Warehouse,
  X,
} from 'lucide-react';
import { CHEMICAL_SDS_LIST } from '../data/chemicalsData';
import type {
  ChemicalSds,
  PhysicalState,
  SdsHazardCategory,
} from '../types/labSafety';
import { filterSdsChemicals } from '../utils/labSafetyLogic';
import { AddSdsModal } from './AddSdsModal';
import { GhsPictogram } from './GhsPictogram';
import { SdsEmergencyModal } from './SdsEmergencyModal';

interface MsdsHubViewProps {
  selectedChemicalId: string;
  externalSelectKey: number;
  customChemicals: ChemicalSds[];
  onSelectChemicalId: (id: string) => void;
  onAddCustomChemical: (record: ChemicalSds) => void;
  onDeleteCustomChemical: (id: string) => void;
  onJumpToTriageWithWashMinutes: (protocolId: string, washMinutes: 15 | 30) => void;
  onOpenEmergencyModal: () => void;
}

const HAZARD_FILTERS: { id: 'all' | SdsHazardCategory; label: string }[] = [
  { id: 'all', label: 'كل المخاطر' },
  { id: 'flammable', label: 'قابل للاشتعال' },
  { id: 'corrosive', label: 'آكل' },
  { id: 'alkaline', label: 'قلوي' },
  { id: 'acidic', label: 'حمضي' },
];

const STATE_FILTERS: { id: 'all' | PhysicalState; label: string }[] = [
  { id: 'all', label: 'كل الحالات' },
  { id: 'liquid', label: 'سائل' },
  { id: 'solid', label: 'صلب / مسحوق' },
];

const HAZARD_CATEGORY_AR: Record<SdsHazardCategory, string> = {
  flammable: 'قابل للاشتعال',
  corrosive: 'آكل',
  alkaline: 'قلوي',
  acidic: 'حمضي',
};

export function MsdsHubView({
  selectedChemicalId,
  externalSelectKey,
  customChemicals,
  onSelectChemicalId,
  onAddCustomChemical,
  onDeleteCustomChemical,
  onJumpToTriageWithWashMinutes,
  onOpenEmergencyModal,
}: MsdsHubViewProps) {
  const [localQuery, setLocalQuery] = useState('');
  const [hazardFilter, setHazardFilter] = useState<'all' | SdsHazardCategory>('all');
  const [stateFilter, setStateFilter] = useState<'all' | PhysicalState>('all');
  const [sourceFilter, setSourceFilter] = useState<
    'all' | 'intaj' | 'general' | 'custom'
  >('all');

  const [emergencyChem, setEmergencyChem] = useState<ChemicalSds | null>(null);
  const [detailChem, setDetailChem] = useState<ChemicalSds | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const allChemicals = useMemo(
    () => [...customChemicals, ...CHEMICAL_SDS_LIST],
    [customChemicals]
  );

  // When navigated from Global Quick Search, open full detail sheet for the chosen chemical immediately
  useEffect(() => {
    if (externalSelectKey === 0) return;
    const found = allChemicals.find((c) => c.id === selectedChemicalId);
    if (found) {
      setDetailChem(found);
    }
  }, [externalSelectKey, selectedChemicalId, allChemicals]);

  // Escape closes detail sheet modal
  useEffect(() => {
    if (!detailChem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetailChem(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailChem]);

  const filteredChemicals = useMemo(
    () =>
      filterSdsChemicals(allChemicals, {
        query: localQuery,
        physicalState: stateFilter,
        hazardCategory: hazardFilter,
        source: sourceFilter,
      }),
    [allChemicals, localQuery, stateFilter, hazardFilter, sourceFilter]
  );

  const intajCount = useMemo(
    () => CHEMICAL_SDS_LIST.filter((c) => c.isIntaj).length,
    []
  );
  const generalCount = useMemo(
    () => CHEMICAL_SDS_LIST.filter((c) => !c.isIntaj).length,
    []
  );

  const hasActiveFilters =
    localQuery.trim().length > 0 ||
    hazardFilter !== 'all' ||
    stateFilter !== 'all' ||
    sourceFilter !== 'all';

  const resetFilters = () => {
    setLocalQuery('');
    setHazardFilter('all');
    setStateFilter('all');
    setSourceFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Header & Add SDS Action */}
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#D97706] dark:text-amber-400">
            القسم (٣) · قاعدة بيانات صحائف السلامة · منتجات INTAJ LLC (منطقة نزوى الصناعية) والكيماويات المخبرية
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            مركز صحائف السلامة الكيميائية (MSDS / SDS Hub)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            ابحث بالاسم أو رقم CAS أو المكونات، وصفِّ حسب الحالة الفيزيائية ونوع الخطر، أو فعّل وضع الطوارئ الفوري لأي مادة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="h-10 px-4 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>إضافة صحيفة SDS جديدة</span>
        </button>
      </div>

      {/* Smart Search & Multi-Facet Filter Bar */}
      <section
        aria-label="أدوات البحث والتصفية الذكية لصحائف السلامة"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4"
      >
        {/* Row 1: Instant Search + Source Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-xl">
            <label htmlFor="msds-search-input" className="sr-only">
              بحث بالاسم أو رقم CAS أو المكونات الكيميائية
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="msds-search-input"
              type="search"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="ابحث بالاسم أو CAS أو المكونات: WZZ-910L، 34411-42-2، 77-92-9، ميثانول، Soda Ash..."
              className="w-full h-10 pr-9 pl-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-[#0284C7]"
            />
            {localQuery && (
              <button
                type="button"
                onClick={() => setLocalQuery('')}
                aria-label="مسح نص البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="تصفية حسب مصدر الصحيفة"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit max-w-full"
          >
            {[
              { id: 'all' as const, label: `الكل (${allChemicals.length})` },
              { id: 'intaj' as const, label: `منتجات INTAJ (${intajCount})` },
              { id: 'general' as const, label: `كيماويات عامة (${generalCount})` },
              { id: 'custom' as const, label: `المضاف محلياً (${customChemicals.length})` },
            ].map((src) => (
              <button
                key={src.id}
                type="button"
                onClick={() => setSourceFilter(src.id)}
                className={`h-8 px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  sourceFilter === src.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {src.label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Hazard Type & Physical State Segmented Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">نوع الخطر:</span>
            <div
              role="group"
              aria-label="تصفية حسب نوع الخطر"
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
            >
              {HAZARD_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setHazardFilter(f.id)}
                  className={`h-8 px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    hazardFilter === f.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-400">الحالة الفيزيائية:</span>
            <div
              role="group"
              aria-label="تصفية حسب الحالة الفيزيائية"
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
            >
              {STATE_FILTERS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStateFilter(st.id)}
                  className={`h-8 px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    stateFilter === st.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Result Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
          <span>
            عرض{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {filteredChemicals.length}
            </strong>{' '}
            من أصل{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {allChemicals.length}
            </strong>{' '}
            صحيفة سلامة
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-[#0284C7] dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300 underline underline-offset-4 cursor-pointer"
            >
              إعادة ضبط جميع الفلاتر
            </button>
          )}
        </div>
      </section>

      {/* SDS Cards Grid */}
      {filteredChemicals.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            لا توجد صحيفة سلامة مطابقة لخيارات البحث والتصفية الحالية.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            يمكنك إعادة ضبط الفلاتر أو إضافة صحيفة SDS جديدة لهذا المنتج الكيميائي.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              عرض جميع الصحائف
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="h-9 px-3.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              إضافة صحيفة SDS جديدة
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredChemicals.map((chem) => {
            const isExtendedWash = chem.washMinutes === 30;
            const hazardText = chem.hazardCategories
              .map((h) => HAZARD_CATEGORY_AR[h])
              .join(' · ');

            return (
              <article
                key={chem.id}
                data-sds-id={chem.id}
                className={`bg-white dark:bg-slate-900 border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isExtendedWash
                    ? 'border-red-300 dark:border-red-800'
                    : chem.tone === 'emergency'
                      ? 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Metadata Line (Clean Unboxed Typography) + GHS Pictograms */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span
                          className={`font-bold ${
                            chem.isIntaj
                              ? 'text-[#0284C7] dark:text-sky-400'
                              : chem.isCustom
                                ? 'text-[#059669] dark:text-emerald-400'
                                : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {chem.isIntaj
                            ? 'INTAJ LLC · نزوى الصناعية'
                            : chem.isCustom
                              ? 'مضاف محلياً'
                              : `مختبر ${chem.labType}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{chem.physicalStateLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            chem.tone === 'emergency'
                              ? 'text-[#DC2626] dark:text-red-400 font-semibold'
                              : 'text-[#D97706] dark:text-amber-400 font-semibold'
                          }
                        >
                          {hazardText}
                        </span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {chem.nameAr}
                      </h2>

                      <div className="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span dir="ltr" className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                          CAS {chem.casNumber}
                        </span>
                        {chem.formula && chem.formula !== chem.nameAr && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr" className="font-mono font-bold text-[#0284C7] dark:text-sky-400">
                              {chem.formula}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {chem.ghsHazards.slice(0, 3).map((ghs) => (
                        <GhsPictogram key={ghs} type={ghs} size={38} />
                      ))}
                    </div>
                  </div>

                  {/* Components & Technical Specs (pH / Flash Point / HMIS / NFPA) */}
                  <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 rounded-lg p-3 space-y-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-700 dark:text-slate-200">المكونات: </span>
                      <span className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {chem.components.join(' · ')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1.5 border-t border-slate-200/70 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      {chem.flashPoint && (
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">نقطة الوميض: </strong>
                          <span className="tabular-nums">{chem.flashPoint}</span>
                        </span>
                      )}
                      {chem.phValue && (
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">الأس الهيدروجيني (pH): </strong>
                          <span className="tabular-nums">{chem.phValue}</span>
                        </span>
                      )}
                      {chem.rating && (
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">
                            تصنيف {chem.rating.system}:{' '}
                          </strong>
                          <span className="font-bold text-[#DC2626] dark:text-red-400 tabular-nums">
                            صحة <span className="font-mono">{chem.rating.health}</span>
                          </span>
                          {' / '}
                          <span className="font-bold text-[#D97706] dark:text-amber-400 tabular-nums">
                            اشتعال <span className="font-mono">{chem.rating.flammability}</span>
                          </span>
                          {chem.rating.physical !== undefined && (
                            <>
                              {' / '}
                              <span className="font-bold text-[#0284C7] dark:text-sky-400 tabular-nums">
                                فيزيائي <span className="font-mono">{chem.rating.physical}</span>
                              </span>
                            </>
                          )}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" aria-hidden="true" />
                        <strong className="text-slate-900 dark:text-slate-100">الغسل: </strong>
                        <span
                          className={`font-bold tabular-nums ${
                            isExtendedWash ? 'text-[#DC2626] dark:text-red-400' : 'text-[#0284C7] dark:text-sky-400'
                          }`}
                        >
                          <span className="font-mono">{chem.washMinutes}</span> دقيقة
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Special 30-Minute Wash Alert (Highlighted prominently on INTAJ WZZ-910L & NaOH) */}
                  {isExtendedWash && (
                    <div className="bg-red-50 dark:bg-red-950/35 border border-red-300 dark:border-red-800 rounded-lg px-3 py-2 flex items-start gap-2 text-xs font-bold text-[#DC2626] dark:text-red-300">
                      <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {chem.washSpecialAlert ??
                          'تنبيه خاص: يتطلب غسلاً مستمراً لمدة 30 دقيقة على الأقل ونقل المصاب للطبيب فوراً!'}
                      </span>
                    </div>
                  )}

                  {/* Quick Fatal Warning Summary */}
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <strong className="text-[#DC2626] dark:text-red-400">تحذير حرج: </strong>
                    {chem.fatalWarning}
                  </p>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectChemicalId(chem.id);
                      setEmergencyChem(chem);
                    }}
                    className="h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Siren className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>وضع الطوارئ للمادة</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectChemicalId(chem.id);
                        setDetailChem(chem);
                      }}
                      className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#0284C7] dark:text-sky-400" aria-hidden="true" />
                      <span>عرض الصحيفة الكاملة</span>
                    </button>

                    {chem.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomChemical(chem.id)}
                        aria-label={`حذف الصحيفة المضافة ${chem.nameAr}`}
                        className="h-9 w-9 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-[#DC2626] dark:text-red-400 inline-flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full SDS Detail Modal (when user clicks "عرض الصحيفة الكاملة" or opens from Global Search) */}
      {detailChem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="full-sds-detail-title"
          className="no-print fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-3 sm:p-4"
          onClick={() => setDetailChem(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-[#0F172A] text-white px-5 py-4 flex items-start justify-between gap-4 border-b border-slate-800">
              <div className="min-w-0">
                <div className="text-xs text-slate-300">
                  {detailChem.manufacturer}
                </div>
                <h2
                  id="full-sds-detail-title"
                  className="text-lg sm:text-xl font-bold mt-0.5"
                >
                  {detailChem.nameAr}
                </h2>
                <div className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span dir="ltr" className="font-mono tabular-nums">
                    CAS {detailChem.casNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{detailChem.physicalStateLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{detailChem.concentration}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailChem;
                    setDetailChem(null);
                    setEmergencyChem(target);
                  }}
                  className="h-9 px-3 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Siren className="w-4 h-4" aria-hidden="true" />
                  <span>وضع الطوارئ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailChem(null)}
                  aria-label="إغلاق الصحيفة الكاملة"
                  className="p-2 rounded-lg text-white/80 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-5">
              {/* Identity, Components & Ratings */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-2 text-sm">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    المكونات والتركيب الكيميائي (القسم ٣)
                  </div>
                  <ul className="space-y-1 text-slate-800 dark:text-slate-200 list-disc list-inside">
                    {detailChem.components.map((comp, idx) => (
                      <li key={idx}>{comp}</li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700 dark:text-slate-300 pt-1">
                    {detailChem.flashPoint && (
                      <span>
                        <strong className="text-slate-900 dark:text-slate-100">نقطة الوميض:</strong> {detailChem.flashPoint}
                      </span>
                    )}
                    {detailChem.phValue && (
                      <span>
                        <strong className="text-slate-900 dark:text-slate-100">pH:</strong> {detailChem.phValue}
                      </span>
                    )}
                    {detailChem.rating && (
                      <span>
                        <strong className="text-slate-900 dark:text-slate-100">{detailChem.rating.system}:</strong> صحة{' '}
                        {detailChem.rating.health} · اشتعال{' '}
                        {detailChem.rating.flammability}
                        {detailChem.rating.physical !== undefined
                          ? ` · فيزيائي ${detailChem.rating.physical}`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {detailChem.ghsHazards.map((ghs) => (
                    <GhsPictogram key={ghs} type={ghs} size={44} />
                  ))}
                </div>
              </div>

              {/* Fatal Warning */}
              <div className="bg-red-50 dark:bg-red-950/35 border border-red-300 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
                <AlertOctagon
                  className="w-5 h-5 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-bold text-[#DC2626] dark:text-red-400">
                    تحذير حرج ومحظور قاتل
                  </div>
                  <p className="text-sm font-semibold text-red-950 dark:text-red-100 mt-1 leading-relaxed">
                    {detailChem.fatalWarning}
                  </p>
                </div>
              </div>

              {/* Section 4: First Aid */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#0284C7] dark:text-sky-400" aria-hidden="true" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      القسم ٤ — الإسعافات الأولية (الغسل: {detailChem.washMinutes} دقيقة)
                    </h3>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-lg p-3.5">
                    <div className="text-xs font-bold text-[#0284C7] dark:text-sky-400">ملامسة العين</div>
                    <p className="text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                      {detailChem.firstAid.eye}
                    </p>
                  </div>
                  <div className="bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 rounded-lg p-3.5">
                    <div className="text-xs font-bold text-[#0284C7] dark:text-sky-400">ملامسة الجلد</div>
                    <p className="text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                      {detailChem.firstAid.skin}
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">الاستنشاق</div>
                    <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                      {detailChem.firstAid.inhalation}
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">الابتلاع</div>
                    <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                      {detailChem.firstAid.ingestion}
                    </p>
                  </div>
                </div>
              </section>

              {/* Sections 5 & 6 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#DC2626] dark:text-red-400">
                    <Flame className="w-4 h-4" aria-hidden="true" />
                    <span>القسم ٥ — مكافحة الحريق والإطفاء</span>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {detailChem.fireControl}
                  </p>
                </div>
                <div className="bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#D97706] dark:text-amber-400">
                    القسم ٦ — احتواء الانسكاب الكيميائي
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {detailChem.spillControl}
                  </p>
                </div>
              </div>

              {/* Section 8 & Storage */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#059669] dark:text-emerald-400">
                    <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>القسم ٨ — معدات الوقاية المطلوبة (PPE)</span>
                  </div>
                  <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                    {detailChem.ppeRequired.map((ppe, idx) => (
                      <li key={idx}>{ppe}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#D97706] dark:text-amber-400">
                    <Warehouse className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>القسم ٧ و١٠ — التخزين والمواد المتنافرة</span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {detailChem.storageInstructions}
                  </p>
                  <div className="text-xs font-bold text-red-700 dark:text-red-400">
                    يُمنع تخزينه قرب:
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc list-inside">
                    {detailChem.incompatibilities.map((inc, idx) => (
                      <li key={idx}>{inc}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Material Emergency Mode Modal (Sections 4, 5, 6, 8 ONLY + Auto 15/30m Wash Timer) */}
      <SdsEmergencyModal
        chemical={emergencyChem}
        onClose={() => setEmergencyChem(null)}
        onJumpToTriageWithWashMinutes={onJumpToTriageWithWashMinutes}
        onOpenEmergencyModal={onOpenEmergencyModal}
      />

      {/* Add Custom SDS Modal */}
      <AddSdsModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSaveNewSds={(record) => {
          onAddCustomChemical(record);
          onSelectChemicalId(record.id);
        }}
      />
    </div>
  );
}
