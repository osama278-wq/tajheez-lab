import { useEffect, useState } from 'react';
import { FilePlus2, Save, X } from 'lucide-react';
import type {
  ChemicalSds,
  CustomSdsInput,
  PhysicalState,
  SdsHazardCategory,
} from '../types/labSafety';
import {
  buildCustomSdsRecord,
  validateCustomSdsInput,
} from '../utils/labSafetyLogic';

interface AddSdsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveNewSds: (record: ChemicalSds) => void;
}

const INITIAL_FORM: CustomSdsInput = {
  nameAr: '',
  manufacturer: '',
  casNumber: '',
  physicalState: 'liquid',
  hazardCategory: 'corrosive',
  washMinutes: 15,
  componentsText: '',
  flashPointOrPh: '',
  section4FirstAid: '',
  section5Fire: '',
  section6Spill: '',
  section8Ppe: '',
};

export function AddSdsModal({
  isOpen,
  onClose,
  onSaveNewSds,
}: AddSdsModalProps) {
  const [form, setForm] = useState<CustomSdsInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const updateField = <K extends keyof CustomSdsInput>(
    field: K,
    value: CustomSdsInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateCustomSdsInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const created = buildCustomSdsRecord(form);
    onSaveNewSds(created);
    setForm(INITIAL_FORM);
    setErrors({});
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-sds-modal-title"
      className="no-print fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <FilePlus2 className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
            <div>
              <h2 id="add-sds-modal-title" className="text-base sm:text-lg font-bold">
                إضافة صحيفة سلامة جديدة (SDS)
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                تُحفظ الصحيفة محلياً على جهاز المختبر وتظهر فوراً في البحث السريع ومركز SDS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نموذج إضافة صحيفة SDS"
            className="p-2 rounded-lg text-white/80 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="sds-name" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                اسم المادة أو المنتج الكيميائي <span className="text-[#DC2626] dark:text-red-400">*</span>
              </label>
              <input
                id="sds-name"
                type="text"
                value={form.nameAr}
                onChange={(e) => updateField('nameAr', e.target.value)}
                placeholder="مثال: محلول أمونيا 25% أو INTAJ..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0284C7]"
              />
              {errors.nameAr && (
                <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">{errors.nameAr}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="sds-cas" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                رقم CAS (اختياري)
              </label>
              <input
                id="sds-cas"
                type="text"
                dir="ltr"
                value={form.casNumber}
                onChange={(e) => updateField('casNumber', e.target.value)}
                placeholder="مثال: 1336-21-6"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-right focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="sds-manufacturer" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                الشركة المصنّعة / المورد
              </label>
              <input
                id="sds-manufacturer"
                type="text"
                value={form.manufacturer}
                onChange={(e) => updateField('manufacturer', e.target.value)}
                placeholder="مثال: شركة إنتاج INTAJ LLC أو مورد المختبر"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="sds-flash-ph" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                نقطة الوميض أو pH (اختياري)
              </label>
              <input
                id="sds-flash-ph"
                type="text"
                value={form.flashPointOrPh}
                onChange={(e) => updateField('flashPointOrPh', e.target.value)}
                placeholder="مثال: pH 11.6 أو 60°C"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0284C7]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="sds-state" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                الحالة الفيزيائية
              </label>
              <select
                id="sds-state"
                value={form.physicalState}
                onChange={(e) =>
                  updateField('physicalState', e.target.value as PhysicalState)
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0284C7]"
              >
                <option value="liquid">سائل</option>
                <option value="solid">صلب / مسحوق</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="sds-hazard" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                نوع الخطر الرئيسي
              </label>
              <select
                id="sds-hazard"
                value={form.hazardCategory}
                onChange={(e) =>
                  updateField('hazardCategory', e.target.value as SdsHazardCategory)
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0284C7]"
              >
                <option value="corrosive">آكل وحارق</option>
                <option value="flammable">قابل للاشتعال</option>
                <option value="alkaline">قلوي</option>
                <option value="acidic">حمضي</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="sds-wash-min" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                مدة الغسل الإلزامية (مؤقت الطوارئ)
              </label>
              <select
                id="sds-wash-min"
                value={form.washMinutes}
                onChange={(e) =>
                  updateField('washMinutes', Number(e.target.value) as 15 | 30)
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0284C7]"
              >
                <option value={15}>15 دقيقة (قياسي)</option>
                <option value={30}>30 دقيقة (مواد حرجة / قلويات)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="sds-components" className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              المكونات الكيميائية ونسبها <span className="text-[#DC2626] dark:text-red-400">*</span>
            </label>
            <input
              id="sds-components"
              type="text"
              value={form.componentsText}
              onChange={(e) => updateField('componentsText', e.target.value)}
              placeholder="مثال: Ammonia (25%)، ماء مقطر (75%) — افصل بفاصلة"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0284C7]"
            />
            {errors.componentsText && (
              <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                {errors.componentsText}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="sds-sec4" className="block text-xs font-bold text-[#0284C7] dark:text-sky-400">
              القسم ٤ — الإسعافات الأولية (العين والجلد) <span className="text-[#DC2626] dark:text-red-400">*</span>
            </label>
            <textarea
              id="sds-sec4"
              rows={2}
              value={form.section4FirstAid}
              onChange={(e) => updateField('section4FirstAid', e.target.value)}
              placeholder="اكتب خطوات الغسل الفوري ونزع الملابس وأي تنبيه خاص..."
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0284C7]"
            />
            {errors.section4FirstAid && (
              <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                {errors.section4FirstAid}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="sds-sec5" className="block text-xs font-bold text-[#DC2626] dark:text-red-400">
                القسم ٥ — الإطفاء ومكافحة الحريق <span className="text-[#DC2626] dark:text-red-400">*</span>
              </label>
              <textarea
                id="sds-sec5"
                rows={2}
                value={form.section5Fire}
                onChange={(e) => updateField('section5Fire', e.target.value)}
                placeholder="مثال: CO2 أو بودرة جافة، ممنوع تيار الماء النفاث"
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0284C7]"
              />
              {errors.section5Fire && (
                <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                  {errors.section5Fire}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="sds-sec6" className="block text-xs font-bold text-[#D97706] dark:text-amber-400">
                القسم ٦ — معالجة الانسكاب <span className="text-[#DC2626] dark:text-red-400">*</span>
              </label>
              <textarea
                id="sds-sec6"
                rows={2}
                value={form.section6Spill}
                onChange={(e) => updateField('section6Spill', e.target.value)}
                placeholder="مثال: امتصاص بالفيرميكوليت وتهوية المختبر"
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0284C7]"
              />
              {errors.section6Spill && (
                <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                  {errors.section6Spill}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="sds-sec8" className="block text-xs font-bold text-[#059669] dark:text-emerald-400">
              القسم ٨ — معدات الوقاية الشخصية المطلوبة (PPE) <span className="text-[#DC2626] dark:text-red-400">*</span>
            </label>
            <input
              id="sds-sec8"
              type="text"
              value={form.section8Ppe}
              onChange={(e) => updateField('section8Ppe', e.target.value)}
              placeholder="مثال: نظارات كيميائية، قفازات نتريل، معطف مختبر (افصل بفاصلة)"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0284C7]"
            />
            {errors.section8Ppe && (
              <p className="text-xs font-semibold text-[#DC2626] dark:text-red-400">
                {errors.section8Ppe}
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>حفظ صحيفة SDS</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
