import { useEffect, useState } from 'react';
import { PhoneCall, Printer, ShieldAlert, X } from 'lucide-react';

interface EmergencyWallPosterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface WallCardProfile {
  schoolName: string;
  labName: string;
  technicianPhone: string;
  assemblyPoint: string;
}

const WALL_CARD_STORAGE_KEY = 'oman_lab_shield_wall_card_v1';

const DEFAULT_WALL_PROFILE: WallCardProfile = {
  schoolName: 'مدرسة ................................ للتعليم الأساسي',
  labName: 'مختبر العلوم / الكيمياء رقم ( ... )',
  technicianPhone: '9991 (الطوارئ) / هاتف الإدارة: ..............',
  assemblyPoint: 'ساحة الطابور الرئيسية — بوابة الإخلاء رقم ( ١ )',
};

function loadWallProfile(): WallCardProfile {
  try {
    const raw = window.localStorage.getItem(WALL_CARD_STORAGE_KEY);
    if (!raw) return DEFAULT_WALL_PROFILE;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const merged = { ...DEFAULT_WALL_PROFILE, ...parsed };
      if (typeof merged.technicianPhone === 'string') {
        merged.technicianPhone = merged.technicianPhone.replaceAll('9999', '9991');
      }
      return merged;
    }
  } catch {
    // fallback
  }
  return DEFAULT_WALL_PROFILE;
}

function WallPosterSheetContent({ profile }: { profile: WallCardProfile }) {
  return (
    <div
      dir="rtl"
      className="bg-white text-slate-900 border-2 border-[#DC2626] rounded-xl overflow-hidden text-right"
    >
      {/* Crimson Header */}
      <div className="bg-[#DC2626] text-white px-5 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-8 h-8 shrink-0" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-semibold text-red-100">
              درع المختبر العُماني · وزارة التربية والتعليم · هيئة الدفاع المدني والإسعاف
            </div>
            <h2 className="text-xl font-bold leading-tight mt-0.5">
              بطاقة الطوارئ المختصرة للمختبر المدرسي
            </h2>
          </div>
        </div>

        <div className="bg-white text-[#DC2626] rounded-lg px-4 py-2 text-center shrink-0">
          <div className="text-[10px] font-bold text-slate-700">
            الدفاع المدني والإسعاف
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums leading-none mt-0.5">
            9991
          </div>
        </div>
      </div>

      {/* School / Lab Metadata Strip */}
      <div className="bg-slate-50 border-b border-slate-200 px-5 py-2.5 grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
        <div>
          <span className="font-bold text-slate-600">المدرسة: </span>
          <span className="font-semibold text-slate-900">{profile.schoolName}</span>
        </div>
        <div>
          <span className="font-bold text-slate-600">المختبر: </span>
          <span className="font-semibold text-slate-900">{profile.labName}</span>
        </div>
        <div>
          <span className="font-bold text-slate-600">نقطة التجمع: </span>
          <span className="font-semibold text-slate-900">{profile.assemblyPoint}</span>
        </div>
        <div>
          <span className="font-bold text-slate-600">التواصل والتبليغ: </span>
          <span className="font-semibold text-slate-900">
            {profile.technicianPhone} · نظام (طارئ)
          </span>
        </div>
      </div>

      {/* 6 Core Emergency Protocols Grid */}
      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs leading-relaxed">
        <div className="border border-sky-300 bg-sky-50/40 rounded-lg p-3 space-y-1">
          <div className="font-bold text-[#0284C7] text-sm">
            ١. رذاذ العين الكيميائي (خلال 10 ثوانٍ)
          </div>
          <p className="text-slate-800">
            غسل فوري بمحطة غسل العين بماء جارٍ فاتر لمدة <strong>15–30 دقيقة</strong> مع فتح الجفنين.
          </p>
          <p className="text-[#DC2626] font-bold">
            ممنوع: فرك العين، تأخير الغسل لنزع العدسات، أو المعادلة الكيميائية.
          </p>
        </div>

        <div className="border border-red-300 bg-red-50/40 rounded-lg p-3 space-y-1">
          <div className="font-bold text-[#DC2626] text-sm">
            ٢. حروق الجلد الكيميائية (دش الطوارئ)
          </div>
          <p className="text-slate-800">
            غسل فوري <strong>15–30 دقيقة</strong> (و<strong>30 دقيقة</strong> لـ INTAJ WZZ-910L) ونزع الملابس أثناء الغسل.
          </p>
          <p className="text-[#DC2626] font-bold">
            ممنوع: المعادلة على الجلد، أو الماء على الصوديوم/البوتاسيوم (يُغطى بالزيت المعدني).
          </p>
        </div>

        <div className="border border-red-300 bg-red-50/40 rounded-lg p-3 space-y-1">
          <div className="font-bold text-[#DC2626] text-sm">
            ٣. الصدمة الكهربائية (240V)
          </div>
          <p className="text-slate-800">
            اضغط <strong>قاطع الطوارئ الأحمر</strong> أولاً، اتصل بـ <strong>9991</strong>، وابدأ CPR (100–120/د) عند غياب التنفس.
          </p>
          <p className="text-[#DC2626] font-bold">
            ممنوع: لمس المصاب قبل فصل الكهرباء أو رش الماء · النقل للمستشفى 100%.
          </p>
        </div>

        <div className="border border-amber-300 bg-amber-50/40 rounded-lg p-3 space-y-1">
          <div className="font-bold text-[#D97706] text-sm">
            ٤. الحروق الحرارية (موقد بنسن / لهب)
          </div>
          <p className="text-slate-800">
            تبريد فوري بماء جارٍ معتدل <strong>20 دقيقة متواصلة</strong>، نزع الساعة/الخواتم، وتغطية بضماد غير لاصق.
          </p>
          <p className="text-[#DC2626] font-bold">
            ممنوع: الثلج المباشر، معجون الأسنان، الكريمات، القطن السائب، أو ثقب الفقاعات.
          </p>
        </div>

        <div className="border border-amber-300 bg-amber-50/40 rounded-lg p-3 space-y-1">
          <div className="font-bold text-[#D97706] text-sm">
            ٥. الغازات السامة وانسكاب الزئبق
          </div>
          <p className="text-slate-800">
            إخلاء فوري للهواء الطلق وتنبيه 9991. في انسكاب الزئبق: أطفئ التكييف واجمع بقطارة + مسحوق الكبريت.
          </p>
          <p className="text-[#DC2626] font-bold">
            ممنوع: المكنسة الكهربائية أو الكنس العادي للزئبق أو دخوله المصارف.
          </p>
        </div>

        <div className="border border-emerald-300 bg-emerald-50/40 rounded-lg p-3 space-y-1">
          <div className="font-bold text-[#059669] text-sm">
            ٦. الجروح الزجاجية والوخز البيولوجي
          </div>
          <p className="text-slate-800">
            ضغط مباشر 5–10 د (تدوين وقت التورنيكيه إن وُضع). في الوخز: غسل لطيف بالماء والصابون وتحويل فوري لـ PEP.
          </p>
          <p className="text-[#DC2626] font-bold">
            ممنوع: سحب الشظايا العميقة، عصر جرح الوخز، أو وضع المبيّض على الجروح.
          </p>
        </div>
      </div>

      {/* Bottom Fire PASS & Spill Strip */}
      <div className="px-5 pb-4 space-y-2.5">
        <div className="bg-slate-900 text-white rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            <strong>قاعدة الطفاية (PASS):</strong> اسحب المسمار · وجّه للقاعدة · اضغط · حرّك يميناً ويساراً
          </span>
          <span className="text-amber-300 font-bold">
            طفاية CO₂ للكهرباء · الرمل الجاف للمعادن القلوية (Na, K, Mg)
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200">
          <span>
            تُعلّق هذه البطاقة في مكان بارز قرب باب المختبر ومحطة غسل العين · مرجع التبليغ الرسمي: نظام (طارئ)
          </span>
          <span className="font-mono font-bold text-[#DC2626]">
            9991 · OMAN CDAA
          </span>
        </div>
      </div>

      {/* Printable Wall Poster Copyright Footer */}
      <div className="border-t border-slate-200 bg-slate-50 px-5 py-2 text-center text-[11px] font-semibold text-slate-700">
        © ٢٠٢٦ الحقوق محفوظة - مختبر التكنولوجيا - مدرسة التجهيز العلمي الخاصة - مسقط
      </div>
    </div>
  );
}

export function EmergencyWallPosterModal({
  isOpen,
  onClose,
}: EmergencyWallPosterModalProps) {
  const [profile, setProfile] = useState<WallCardProfile>(loadWallProfile);

  useEffect(() => {
    try {
      window.localStorage.setItem(WALL_CARD_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore quota
    }
  }, [profile]);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  const handlePrintWallCard = () => {
    document.body.dataset.printMode = 'wall-poster';
    window.print();
    window.setTimeout(() => {
      delete document.body.dataset.printMode;
    }, 600);
  };

  return (
    <>
      {/* Dedicated Print-Only A4 Root (Always clean light ink-friendly A4 layout) */}
      <div className="print-only-sheet print-wall-poster-root">
        <WallPosterSheetContent profile={profile} />
      </div>

      {/* Screen Preview & Customizer Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wall-poster-modal-title"
          className="no-print fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-4"
          onClick={onClose}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Bar */}
            <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="wall-poster-modal-title"
                  className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  طباعة بطاقة الطوارئ المختصرة لجدار المختبر (A4)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  خصّص بيانات المدرسة والمختبر أدناه (تُحفظ محلياً) ثم اطبع البطاقة وعلّقها قرب محطة الغسل.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handlePrintWallCard}
                  className="h-10 px-4 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>طباعة البطاقة (A4)</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق معاينة بطاقة الجدار"
                  className="h-10 w-10 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Quick Lab Customizer Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                <div className="space-y-1">
                  <label
                    htmlFor="wall-school"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    اسم المدرسة (يظهر في ترويسة البطاقة)
                  </label>
                  <input
                    id="wall-school"
                    type="text"
                    value={profile.schoolName}
                    onChange={(e) =>
                      setProfile({ ...profile, schoolName: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="wall-lab"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    اسم ورقم المختبر
                  </label>
                  <input
                    id="wall-lab"
                    type="text"
                    value={profile.labName}
                    onChange={(e) =>
                      setProfile({ ...profile, labName: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="wall-assembly"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    نقطة التجمع ومخرج الإخلاء
                  </label>
                  <input
                    id="wall-assembly"
                    type="text"
                    value={profile.assemblyPoint}
                    onChange={(e) =>
                      setProfile({ ...profile, assemblyPoint: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="wall-phone"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    هاتف الإدارة / فني المختبر
                  </label>
                  <input
                    id="wall-phone"
                    type="text"
                    value={profile.technicianPhone}
                    onChange={(e) =>
                      setProfile({ ...profile, technicianPhone: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Live Print Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>معاينة حية لبطاقة الجدار (تُطبع بخلفية بيضاء عالية التباين)</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[#DC2626] font-bold">
                    <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                    9991
                  </span>
                </div>
                <WallPosterSheetContent profile={profile} />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
