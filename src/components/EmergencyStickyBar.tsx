import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Moon,
  PhoneCall,
  Printer,
  Search,
  ShieldAlert,
  Siren,
  Sun,
  X,
} from 'lucide-react';
import type { ChemicalSds, SearchResultItem } from '../types/labSafety';
import { searchGlobalSafety } from '../utils/labSafetyLogic';

interface EmergencyStickyBarProps {
  customChemicals: ChemicalSds[];
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onOpenWallPosterModal: () => void;
  onGoHome: () => void;
  onImmediateFirstAid: () => void;
  onOpenEmergencyModal: () => void;
  onSelectSearchResult: (result: SearchResultItem) => void;
}

export function EmergencyStickyBar({
  customChemicals,
  isDarkMode,
  onToggleTheme,
  onOpenWallPosterModal,
  onGoHome,
  onImmediateFirstAid,
  onOpenEmergencyModal,
  onSelectSearchResult,
}: EmergencyStickyBarProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () => searchGlobalSafety(query, customChemicals),
    [query, customChemicals]
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const handleSelect = (item: SearchResultItem) => {
    onSelectSearchResult(item);
    setQuery('');
    setIsOpen(false);
    setMobileSearchOpen(false);
  };

  const getToneColor = (tone: SearchResultItem['tone']) => {
    switch (tone) {
      case 'emergency':
        return 'text-[#DC2626] dark:text-red-400';
      case 'warning':
        return 'text-[#D97706] dark:text-amber-400';
      case 'safe':
        return 'text-[#059669] dark:text-emerald-400';
      case 'medical':
        return 'text-[#0284C7] dark:text-sky-400';
    }
  };

  const renderSearchDropdown = () => {
    if (!isOpen || !query.trim()) return null;
    return (
      <div
        role="listbox"
        aria-label="نتائج البحث السريع"
        className="absolute top-full right-0 left-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-lg overflow-hidden z-50 max-h-[360px] overflow-y-auto"
      >
        {results.length === 0 ? (
          <div className="p-4 text-sm text-slate-600 dark:text-slate-400 text-center">
            لا توجد نتائج مطابقة لـ «{query}». جرّب البحث باسم مادة (مثل HCl أو الزئبق) أو إصابة (مثل حرق أو عين).
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="w-full text-right px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:bg-slate-50 dark:focus-visible:bg-slate-800 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 mt-0.5 ${getToneColor(
                      item.tone
                    )}`}
                  >
                    {item.typeLabel}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <header
      ref={containerRef}
      className="no-print sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-[1440px] w-full mx-auto px-2.5 sm:px-5 h-15 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Brand Wordmark (Returns to Dashboard) */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-1.5 sm:gap-2 text-right group shrink-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-label="العودة إلى الشاشة الرئيسية — درع المختبر العُماني"
        >
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#0F172A] dark:bg-sky-600 text-white flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-white" aria-hidden="true" />
          </span>
          <span className="text-xs sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            <span className="sm:hidden">درع المختبر</span>
            <span className="hidden sm:inline">درع المختبر العُماني</span>
          </span>
        </button>

        {/* Global Quick Search (Desktop & Tablet) */}
        <div className="hidden md:block relative flex-1 max-w-lg">
          <label htmlFor="global-safety-search" className="sr-only">
            بحث فوري عن إصابة أو مادة كيميائية أو إجراء سلامة
          </label>
          <Search
            className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="global-safety-search"
            type="search"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            placeholder="بحث فوري: رذاذ عين، WZZ-910L، زئبق، صدمة كهربائية..."
            className="w-full h-10 pr-10 pl-9 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-950 focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="مسح البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {renderSearchDropdown()}
        </div>

        {/* Utility & Emergency Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="فتح البحث الفوري"
            aria-expanded={mobileSearchOpen}
            className="md:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            {mobileSearchOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Search className="w-4 h-4" />
            )}
          </button>

          {/* Light / Dark Mode Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              isDarkMode ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'
            }
            title={isDarkMode ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="h-8 w-8 sm:h-10 sm:w-10 inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Print Lab Wall Emergency Card (Desktop/Tablet) */}
          <button
            type="button"
            onClick={onOpenWallPosterModal}
            aria-label="طباعة بطاقة الطوارئ الجدارية للمختبر"
            title="طباعة بطاقة الطوارئ لتعليقها على جدار المختبر"
            className="hidden sm:inline-flex h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">بطاقة الجدار</span>
          </button>

          {/* Oman 9999 & Tare' Button */}
          <button
            type="button"
            onClick={onOpenEmergencyModal}
            className="h-8 sm:h-10 px-2 sm:px-3.5 rounded-lg border border-[#DC2626] bg-red-50 dark:bg-red-950/50 text-[#DC2626] dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950 transition-colors inline-flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="طوارئ عُمان 9999 ومرجع نظام طارئ"
          >
            <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            <span className="font-mono tabular-nums tracking-tight">9999</span>
            <span className="hidden sm:inline text-xs font-semibold text-red-800 dark:text-red-300">
              · طارئ
            </span>
          </button>

          {/* Immediate First Aid CTA */}
          <button
            type="button"
            onClick={onImmediateFirstAid}
            className="h-8 sm:h-10 px-2 sm:px-4 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white transition-colors inline-flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Siren className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">إسعاف</span>
            <span className="hidden sm:inline">إسعاف فوري الآن</span>
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 relative">
          <div className="relative">
            <label htmlFor="mobile-safety-search" className="sr-only">
              بحث فوري عن إصابة أو مادة كيميائية
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={mobileInputRef}
              id="mobile-safety-search"
              type="search"
              value={query}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
              }}
              placeholder="ابحث عن إصابة، مادة (WZZ-910L)، أو إجراء..."
              className="w-full h-10 pr-9 pl-9 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:border-[#0284C7]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="مسح النص"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            {renderSearchDropdown()}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
              <span>للحالات الحرجة اتصل بـ 9999</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                onOpenWallPosterModal();
              }}
              className="font-bold text-[#0284C7] dark:text-sky-400 inline-flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة بطاقة الجدار</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
