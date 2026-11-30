import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

type NfpaQuadrant = 'health' | 'flammability' | 'instability' | 'special';
type NfpaSpecialCode = '' | 'OX' | 'W';

interface NfpaPreset {
  id: string;
  label: string;
  health: number;
  flammability: number;
  instability: number;
  special: NfpaSpecialCode;
  note: string;
}

const NFPA_PRESETS: NfpaPreset[] = [
  {
    id: 'citric',
    label: 'INTAJ Citric Acid (3/1/0)',
    health: 3,
    flammability: 1,
    instability: 0,
    special: '',
    note: 'حمض الستريك اللامائي: خطر صحي شديد على العين (3)، قابلية اشتعال غباري منخفضة (1).',
  },
  {
    id: 'uic',
    label: 'INTAJ UIC NE-002F (2/3/0)',
    health: 2,
    flammability: 3,
    instability: 0,
    special: '',
    note: 'خليط الميثانول: نقطة وميض 29.4°C (اشتعال 3)، سام بالاستنشاق والجلد (صحة 2).',
  },
  {
    id: 'sodium',
    label: 'الصوديوم الفلزي Na (3/3/2 · W)',
    health: 3,
    flammability: 3,
    instability: 2,
    special: 'W',
    note: 'ممنوع استخدام الماء إطلاقاً (رمز W المشطوب) — يتفاعل بانفجار محرراً الهيدروجين.',
  },
  {
    id: 'hno3',
    label: 'حمض النيتريك HNO₃ (3/0/0 · OX)',
    health: 3,
    flammability: 0,
    instability: 0,
    special: 'OX',
    note: 'مؤكسد قوي (رمز OX) يؤجج اشتعال المواد العضوية والقابلة للاشتعال ويجب عزله عنها.',
  },
];

const HEALTH_SCALE: Record<number, string> = {
  0: '0 — لا يشكّل خطراً صحياً إضافياً في ظروف الحريق العادية.',
  1: '1 — خطر بسيط: يسبب تهيجاً طفيفاً مؤقتاً للجلد أو العين.',
  2: '2 — خطر متوسط: قد يسبب عجزاً مؤقتاً أو إصابة متوسطة عند التعرض الشديد.',
  3: '3 — خطر شديد: التعرض القصير قد يسبب إصابة خطيرة مؤقتة أو دائمة (مثل حروق العين).',
  4: '4 — قاتل: التعرض الوجيز جداً قد يسبب الوفاة أو إصابة دائمة بالغة.',
};

const FLAMMABILITY_SCALE: Record<number, string> = {
  0: '0 — غير قابل للاشتعال في الظروف الاعتيادية.',
  1: '1 — يحتاج إلى تسخين مسبق قبل أن يشتعل (نقطة وميض > 93°C).',
  2: '2 — يشتعل عند التسخين المعتدل (نقطة وميض بين 37.8°C و93°C).',
  3: '3 — سائل سريع الاشتعال في درجات الحرارة المحيطة (نقطة وميض < 37.8°C).',
  4: '4 — شديد الاشتعال: يتبخر بسرعة ويشتعل فوراً في الهواء العادي (نقطة وميض < 22.8°C).',
};

const INSTABILITY_SCALE: Record<number, string> = {
  0: '0 — مستقر كيميائياً حتى عند التعرض للحريق ولا يتفاعل مع الماء.',
  1: '1 — مستقر عادةً، لكنه قد يصبح غير مستقر عند درجات الحرارة والضغط المرتفعين.',
  2: '2 — قابل لتغير كيميائي عنيف دون انفجار، أو يتفاعل بعنف مع الماء.',
  3: '3 — قابل للانفجار أو التفكك العنيف عند الصدمة أو التسخين أو التفاعل مع الماء.',
  4: '4 — قابل للانفجار الفوري في درجات الحرارة والضغط العاديين.',
};

const SPECIAL_MEANINGS: Record<NfpaSpecialCode, { title: string; desc: string }> = {
  '': {
    title: 'لا يوجد رمز خاص إضافي',
    desc: 'المادة لا تحمل تنبيهاً خاصاً إضافياً في الخانة البيضاء (اتبع تصنيف الألوان الثلاثة وصحيفة SDS).',
  },
  OX: {
    title: 'OX — مادة مؤكسدة قوية (Oxidizer)',
    desc: 'تطلق الأكسجين وتؤجج الحرائق بعنف؛ يجب فصلها تماماً عن المواد القابلة للاشتعال والعضوية.',
  },
  W: {
    title: 'W المشطوبة (₩) — متفاعل بعنف مع الماء (Use No Water)',
    desc: 'ممنوع منعاً باتاً استخدام الماء في الإطفاء أو التنظيف أو على الجلد (مثل الصوديوم والبوتاسيوم)؛ يُستخدم الرمل الجاف أو الزيت المعدني.',
  },
};

export function Nfpa704InteractiveDiamond() {
  const [health, setHealth] = useState<number>(3);
  const [flammability, setFlammability] = useState<number>(1);
  const [instability, setInstability] = useState<number>(0);
  const [special, setSpecial] = useState<NfpaSpecialCode>('');
  const [activeQuadrant, setActiveQuadrant] = useState<NfpaQuadrant>('health');
  const [activePresetId, setActivePresetId] = useState<string>('citric');

  const applyPreset = (preset: NfpaPreset) => {
    setActivePresetId(preset.id);
    setHealth(preset.health);
    setFlammability(preset.flammability);
    setInstability(preset.instability);
    setSpecial(preset.special);
    if (preset.special) {
      setActiveQuadrant('special');
    } else if (preset.flammability >= 3) {
      setActiveQuadrant('flammability');
    } else {
      setActiveQuadrant('health');
    }
  };

  const activePreset = NFPA_PRESETS.find((p) => p.id === activePresetId);

  return (
    <section
      aria-labelledby="nfpa-704-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="text-xs font-bold text-[#DC2626] dark:text-red-400">
            معين الخطورة القياسي · NFPA 704 Fire Diamond
          </div>
          <h3 id="nfpa-704-heading" className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            الدليل التفاعلي لمعين NFPA 704 (الألوان الأربعة + OX و ₩)
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            انقر على أي لون داخل المعين أو جرّب أمثلة المختبر لقراءة دلالة الدرجات من 0 إلى 4 والرموز الخاصة.
          </p>
        </div>
      </div>

      {/* Quick Real Lab Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-600 dark:text-slate-400">أمثلة مختبرية:</span>
        {NFPA_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className={`h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
              activePresetId === preset.id
                ? 'bg-[#0F172A] dark:bg-sky-600 border-[#0F172A] dark:border-sky-500 text-white'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Interactive 4-Quadrant SVG Diamond */}
        <div className="lg:col-span-5 flex flex-col items-center gap-4">
          <svg
            viewBox="0 0 240 240"
            className="w-56 h-56 sm:w-64 sm:h-64 select-none"
            role="img"
            aria-label={`معين NFPA 704: صحة ${health}، اشتعال ${flammability}، عدم استقرار ${instability}، خاص ${special || 'لا يوجد'}`}
          >
            {/* Top Quadrant: Red — Flammability */}
            <g
              onClick={() => setActiveQuadrant('flammability')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`الاشتعال (أحمر): ${flammability}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setActiveQuadrant('flammability');
              }}
            >
              <polygon
                points="120,12 174,66 120,120 66,66"
                fill="#DC2626"
                stroke={activeQuadrant === 'flammability' ? '#0F172A' : '#FFFFFF'}
                strokeWidth={activeQuadrant === 'flammability' ? '4' : '2.5'}
              />
              <text
                x="120"
                y="79"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="36"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {flammability}
              </text>
            </g>

            {/* Left Quadrant: Blue — Health */}
            <g
              onClick={() => setActiveQuadrant('health')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`الخطر الصحي (أزرق): ${health}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setActiveQuadrant('health');
              }}
            >
              <polygon
                points="66,66 120,120 66,174 12,120"
                fill="#0284C7"
                stroke={activeQuadrant === 'health' ? '#0F172A' : '#FFFFFF'}
                strokeWidth={activeQuadrant === 'health' ? '4' : '2.5'}
              />
              <text
                x="66"
                y="133"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="36"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {health}
              </text>
            </g>

            {/* Right Quadrant: Yellow — Instability / Reactivity */}
            <g
              onClick={() => setActiveQuadrant('instability')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`عدم الاستقرار والتفاعلية (أصفر): ${instability}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setActiveQuadrant('instability');
              }}
            >
              <polygon
                points="174,66 228,120 174,174 120,120"
                fill="#FACC15"
                stroke={activeQuadrant === 'instability' ? '#0F172A' : '#FFFFFF'}
                strokeWidth={activeQuadrant === 'instability' ? '4' : '2.5'}
              />
              <text
                x="174"
                y="133"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="36"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {instability}
              </text>
            </g>

            {/* Bottom Quadrant: White — Special Hazards (OX, W) */}
            <g
              onClick={() => setActiveQuadrant('special')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`مخاطر خاصة (أبيض): ${special || 'لا يوجد'}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setActiveQuadrant('special');
              }}
            >
              <polygon
                points="120,120 174,174 120,228 66,174"
                fill="#FFFFFF"
                stroke={activeQuadrant === 'special' ? '#0F172A' : '#94A3B8'}
                strokeWidth={activeQuadrant === 'special' ? '4' : '2.5'}
              />
              {special === 'OX' && (
                <text
                  x="120"
                  y="185"
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="28"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  OX
                </text>
              )}
              {special === 'W' && (
                <g>
                  <text
                    x="120"
                    y="186"
                    textAnchor="middle"
                    fill="#DC2626"
                    fontSize="30"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    W
                  </text>
                  <line
                    x1="100"
                    y1="175"
                    x2="140"
                    y2="175"
                    stroke="#DC2626"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </g>
              )}
              {special === '' && (
                <text
                  x="120"
                  y="182"
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="16"
                  fontWeight="600"
                >
                  —
                </text>
              )}
            </g>
          </svg>

          {/* Compact Color Key Legend */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setActiveQuadrant('health')}
              className={`inline-flex items-center gap-1.5 cursor-pointer ${
                activeQuadrant === 'health' ? 'font-bold text-[#0284C7] dark:text-sky-400' : ''
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0284C7]" />
              <span>أزرق: الصحة</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveQuadrant('flammability')}
              className={`inline-flex items-center gap-1.5 cursor-pointer ${
                activeQuadrant === 'flammability' ? 'font-bold text-[#DC2626] dark:text-red-400' : ''
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626]" />
              <span>أحمر: الاشتعال</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveQuadrant('instability')}
              className={`inline-flex items-center gap-1.5 cursor-pointer ${
                activeQuadrant === 'instability' ? 'font-bold text-[#D97706] dark:text-amber-400' : ''
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-xs bg-[#FACC15] border border-amber-400" />
              <span>أصفر: التفاعلية</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveQuadrant('special')}
              className={`inline-flex items-center gap-1.5 cursor-pointer ${
                activeQuadrant === 'special' ? 'font-bold text-slate-900 dark:text-slate-100' : ''
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-xs bg-white border border-slate-400" />
              <span>أبيض: خاص (OX / ₩)</span>
            </button>
          </div>
        </div>

        {/* Interactive Inspector & Custom Rating Selector */}
        <div className="lg:col-span-7 space-y-4">
          {activePreset && (
            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-xs text-slate-700 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-slate-100">مثال مختبري: </strong>
              {activePreset.note}
            </div>
          )}

          {/* Quadrant Selector & Score Controls */}
          <div className="bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            {activeQuadrant === 'health' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#0284C7] dark:text-sky-400">
                    المعين الأزرق — الخطر الصحي (Health Hazard)
                  </h4>
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setActivePresetId('');
                          setHealth(n);
                        }}
                        className={`w-8 h-8 rounded-md text-xs font-bold font-mono cursor-pointer ${
                          health === n
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-sky-100 dark:hover:bg-sky-900/50'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <p
                  data-testid="nfpa-quadrant-explanation"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed"
                >
                  {HEALTH_SCALE[health]}
                </p>
              </>
            )}

            {activeQuadrant === 'flammability' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#DC2626] dark:text-red-400">
                    المعين الأحمر — القابلية للاشتعال (Flammability)
                  </h4>
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setActivePresetId('');
                          setFlammability(n);
                        }}
                        className={`w-8 h-8 rounded-md text-xs font-bold font-mono cursor-pointer ${
                          flammability === n
                            ? 'bg-[#DC2626] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-red-100 dark:hover:bg-red-900/50'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <p
                  data-testid="nfpa-quadrant-explanation"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed"
                >
                  {FLAMMABILITY_SCALE[flammability]}
                </p>
              </>
            )}

            {activeQuadrant === 'instability' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#D97706] dark:text-amber-400">
                    المعين الأصفر — عدم الاستقرار والتفاعلية (Instability)
                  </h4>
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setActivePresetId('');
                          setInstability(n);
                        }}
                        className={`w-8 h-8 rounded-md text-xs font-bold font-mono cursor-pointer ${
                          instability === n
                            ? 'bg-[#D97706] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <p
                  data-testid="nfpa-quadrant-explanation"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed"
                >
                  {INSTABILITY_SCALE[instability]}
                </p>
              </>
            )}

            {activeQuadrant === 'special' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    المعين الأبيض — الرموز الخاصة (Special Hazards)
                  </h4>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { code: '' as const, label: 'بدون' },
                        { code: 'OX' as const, label: 'OX (مؤكسد)' },
                        { code: 'W' as const, label: '₩ (لا للماء)' },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.code || 'none'}
                        type="button"
                        onClick={() => {
                          setActivePresetId('');
                          setSpecial(opt.code);
                        }}
                        className={`h-8 px-2.5 rounded-md text-xs font-bold cursor-pointer ${
                          special === opt.code
                            ? 'bg-[#0F172A] dark:bg-sky-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div data-testid="nfpa-quadrant-explanation" className="space-y-1">
                  <div className="text-sm font-bold text-[#DC2626] dark:text-red-400">
                    {SPECIAL_MEANINGS[special].title}
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {SPECIAL_MEANINGS[special].desc}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Permanent Reference Cards for OX & W */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3 space-y-1">
              <div className="font-bold text-[#D97706] dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  الرمز <span className="font-mono">OX</span> (مؤكسد)
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                يغذي الحريق بالأكسجين — يُخزن بعيداً تماماً عن السوائل القابلة للاشتعال والمواد العضوية.
              </p>
            </div>
            <div className="bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-3 space-y-1">
              <div className="font-bold text-[#DC2626] dark:text-red-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  الرمز <span className="font-mono line-through">W</span> (تفاعل عنيف مع الماء)
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                ممنوع الماء نهائياً في الإطفاء أو الغسل (مثل Na وK) — يُطفأ بالرمل الجاف أو الفئة D فقط.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
