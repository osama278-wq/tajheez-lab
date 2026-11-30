import { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Droplets,
  Flame,
  FlaskConical,
  HeartPulse,
  Pause,
  Play,
  RotateCcw,
  Thermometer,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { IDLH_GAS_TABLE, SPECIAL_CHEMICAL_EXCEPTIONS } from '../data/protocolsData';
import type { TriageToolType } from '../types/labSafety';
import {
  advanceCprCycle,
  bpmToIntervalMs,
  clampCprBpm,
  formatTimerSeconds,
} from '../utils/labSafetyLogic';

interface TriageActionToolsProps {
  recommendedTool?: TriageToolType;
  recommendedPresetMinutes?: number;
  washMinutesOverride?: 15 | 30;
  washOverrideKey?: number;
  exceptionsModalOpen: boolean;
  onOpenExceptionsModal: () => void;
  onCloseExceptionsModal: () => void;
}

const EYEWASH_PRESETS = [
  { minutes: 15, label: '15 دقيقة', sub: 'أحماض ومخرشات' },
  { minutes: 20, label: '20 دقيقة', sub: 'حروق كيميائية عامة' },
  { minutes: 30, label: '30 دقيقة', sub: 'قلويات (NaOH / NH₃)' },
  { minutes: 60, label: '60 دقيقة', sub: 'قلويات شديدة' },
];

const CPR_BPM_OPTIONS = [100, 110, 120];

function playBeep(
  ctx: AudioContext | null,
  frequency = 880,
  durationMs = 55
): void {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + durationMs / 1000
    );
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Audio playback may be blocked in headless or muted browsers
  }
}

export function TriageActionTools({
  recommendedTool,
  recommendedPresetMinutes,
  washMinutesOverride,
  washOverrideKey,
  exceptionsModalOpen,
  onOpenExceptionsModal,
  onCloseExceptionsModal,
}: TriageActionToolsProps) {
  const [activeTool, setActiveTool] = useState<'eyewash' | 'thermal' | 'cpr'>(
    washMinutesOverride
      ? 'eyewash'
      : recommendedTool === 'thermal'
        ? 'thermal'
        : recommendedTool === 'cpr'
          ? 'cpr'
          : 'eyewash'
  );

  // 1. Eyewash & Safety Shower Countdown Timer
  const initialEyewashMin = washMinutesOverride ?? recommendedPresetMinutes ?? 15;
  const [eyewashMinutes, setEyewashMinutes] = useState<number>(initialEyewashMin);
  const [eyewashRemaining, setEyewashRemaining] = useState<number>(
    initialEyewashMin * 60
  );
  const [eyewashRunning, setEyewashRunning] = useState(false);

  // 2. Thermal Burn Cooling Countdown Timer (Fixed 20 min AHA/ARC 2024)
  const [thermalRemaining, setThermalRemaining] = useState<number>(20 * 60);
  const [thermalRunning, setThermalRunning] = useState(false);

  // 3. CPR Metronome (100–120 BPM)
  const [cprBpm, setCprBpm] = useState<number>(110);
  const [cprRunning, setCprRunning] = useState(false);
  const [cprMuted, setCprMuted] = useState(false);
  const [cprCompression, setCprCompression] = useState<number>(0);
  const [cprCycles, setCprCycles] = useState<number>(0);
  const [cprBeatFlash, setCprBeatFlash] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const anyToolRunningRef = useRef(false);
  anyToolRunningRef.current = eyewashRunning || thermalRunning || cprRunning;

  const ensureAudioContext = () => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  // Sync active tool ONLY when user switches to a different injury recommendation (never when pausing a timer)
  useEffect(() => {
    if (anyToolRunningRef.current) return;
    if (recommendedTool === 'thermal') {
      setActiveTool('thermal');
    } else if (recommendedTool === 'cpr') {
      setActiveTool('cpr');
    } else if (recommendedTool === 'eyewash') {
      setActiveTool('eyewash');
      if (recommendedPresetMinutes) {
        setEyewashMinutes(recommendedPresetMinutes);
        setEyewashRemaining(recommendedPresetMinutes * 60);
      }
    }
  }, [recommendedTool, recommendedPresetMinutes]);

  // Apply explicit wash timer preset override when jumping from SDS Emergency Mode (15 or 30 min)
  useEffect(() => {
    if (!washMinutesOverride || !washOverrideKey) return;
    setActiveTool('eyewash');
    setEyewashRunning(false);
    setEyewashMinutes(washMinutesOverride);
    setEyewashRemaining(washMinutesOverride * 60);
  }, [washMinutesOverride, washOverrideKey]);

  // Eyewash interval
  useEffect(() => {
    if (!eyewashRunning || eyewashRemaining <= 0) {
      if (eyewashRemaining <= 0 && eyewashRunning) {
        setEyewashRunning(false);
        playBeep(audioCtxRef.current, 1046, 220);
      }
      return;
    }
    const id = window.setInterval(() => {
      setEyewashRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [eyewashRunning, eyewashRemaining]);

  // Thermal cooling interval
  useEffect(() => {
    if (!thermalRunning || thermalRemaining <= 0) {
      if (thermalRemaining <= 0 && thermalRunning) {
        setThermalRunning(false);
        playBeep(audioCtxRef.current, 1046, 220);
      }
      return;
    }
    const id = window.setInterval(() => {
      setThermalRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [thermalRunning, thermalRemaining]);

  // CPR Metronome interval
  useEffect(() => {
    if (!cprRunning) {
      setCprBeatFlash(false);
      return;
    }

    const intervalMs = bpmToIntervalMs(cprBpm);
    let flashTimeout: number | undefined;

    const tick = () => {
      setCprBeatFlash(true);
      flashTimeout = window.setTimeout(() => setCprBeatFlash(false), 120);

      setCprCompression((prevComp) => {
        const nextState = advanceCprCycle(prevComp, 0);
        if (nextState.isBreathCue) {
          setCprCycles((c) => c + 1);
        }
        if (!cprMuted) {
          playBeep(
            audioCtxRef.current,
            nextState.isBreathCue ? 1175 : 784,
            nextState.isBreathCue ? 120 : 48
          );
        }
        return nextState.compression;
      });
    };

    tick();
    const id = window.setInterval(tick, intervalMs);
    return () => {
      window.clearInterval(id);
      if (flashTimeout) window.clearTimeout(flashTimeout);
    };
  }, [cprRunning, cprBpm, cprMuted]);

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handleSelectEyewashPreset = (minutes: number) => {
    setEyewashRunning(false);
    setEyewashMinutes(minutes);
    setEyewashRemaining(minutes * 60);
  };

  const eyewashTotal = eyewashMinutes * 60;
  const eyewashProgress =
    eyewashTotal > 0
      ? Math.round(((eyewashTotal - eyewashRemaining) / eyewashTotal) * 100)
      : 0;

  const thermalTotal = 20 * 60;
  const thermalProgress = Math.round(
    ((thermalTotal - thermalRemaining) / thermalTotal) * 100
  );

  return (
    <section
      aria-label="الأدوات التفاعلية المدمجة للطوارئ"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      {/* Tools Dock Header Bar */}
      <div className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="اختيار أداة التدخل السريع"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTool === 'eyewash'}
            onClick={() => setActiveTool('eyewash')}
            className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              activeTool === 'eyewash'
                ? 'bg-[#0284C7] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0284C7]'
            }`}
          >
            <Droplets className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مؤقت غسل العين والدش</span>
            {eyewashRunning && (
              <span className="font-mono tabular-nums text-[11px] opacity-90">
                ({formatTimerSeconds(eyewashRemaining)})
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTool === 'thermal'}
            onClick={() => setActiveTool('thermal')}
            className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              activeTool === 'thermal'
                ? 'bg-[#D97706] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#D97706]'
            }`}
          >
            <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مؤقت تبريد الحروق (٢٠ د)</span>
            {thermalRunning && (
              <span className="font-mono tabular-nums text-[11px] opacity-90">
                ({formatTimerSeconds(thermalRemaining)})
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTool === 'cpr'}
            onClick={() => setActiveTool('cpr')}
            className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              activeTool === 'cpr'
                ? 'bg-[#DC2626] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#DC2626]'
            }`}
          >
            <HeartPulse className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>منبه الإنعاش CPR</span>
            {cprRunning && (
              <span className="font-mono tabular-nums text-[11px] opacity-90">
                ({cprBpm})
              </span>
            )}
          </button>
        </div>

        {/* Special Chemical Exceptions Modal Trigger */}
        <button
          type="button"
          onClick={onOpenExceptionsModal}
          className="h-9 px-3.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-[#DC2626] dark:text-red-400 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
        >
          <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>الاستثناءات الكيميائية الخاصة (HF / IDLH)</span>
        </button>
      </div>

      {/* Tool 1: Eyewash & Safety Shower Countdown Timer */}
      {activeTool === 'eyewash' && (
        <div className="p-4 sm:p-5 space-y-4 bg-sky-50/40 dark:bg-sky-950/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0284C7] dark:text-sky-400">
                مؤقت غسل العين ودش الطوارئ التفاعلي · ANSI/ISEA Z358.1
              </div>
              <div className="flex flex-wrap items-baseline gap-3">
                <span
                  data-testid="eyewash-timer-display"
                  className="text-4xl font-bold font-mono tabular-nums text-[#0284C7] dark:text-sky-400"
                >
                  {formatTimerSeconds(eyewashRemaining)}
                </span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  المدة المختارة: {eyewashMinutes} دقيقة
                </span>
              </div>
            </div>

            {/* Presets: 15, 20, 30, 60 min */}
            <div className="flex flex-wrap items-center gap-1.5">
              {EYEWASH_PRESETS.map((preset) => {
                const isSelected = eyewashMinutes === preset.minutes;
                return (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => handleSelectEyewashPreset(preset.minutes)}
                    aria-pressed={isSelected}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#0F172A] dark:bg-sky-600 border-[#0F172A] dark:border-sky-500 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[#0284C7]'
                    }`}
                  >
                    <span>{preset.label}</span>
                    <span
                      className={`block text-[10px] font-normal ${
                        isSelected ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {preset.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  ensureAudioContext();
                  setEyewashRunning((r) => !r);
                }}
                className={`h-10 px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  eyewashRunning
                    ? 'bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 text-white'
                    : 'bg-[#0284C7] hover:bg-sky-700 text-white'
                }`}
              >
                {eyewashRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>بدء الغسل</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEyewashRunning(false);
                  setEyewashRemaining(eyewashMinutes * 60);
                }}
                aria-label="إعادة ضبط مؤقت غسل العين"
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة</span>
              </button>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-sky-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-[#0284C7] transition-all duration-300"
              style={{ width: `${eyewashProgress}%` }}
            />
          </div>

          {/* Mandatory ANSI/ISEA Z358.1 Alerts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-900/60 rounded-lg px-3.5 py-2.5 flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <Thermometer
                className="w-4 h-4 text-[#0284C7] dark:text-sky-400 shrink-0"
                aria-hidden="true"
              />
              <span>
                <strong className="text-slate-900 dark:text-slate-100">حرارة الماء الفاتر المطلوبة: </strong>
                <span dir="ltr" className="font-mono font-bold text-[#0284C7] dark:text-sky-400">
                  16–38 °C
                </span>{' '}
                (متدفق بلطف دون ضغط مرتفع).
              </span>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 rounded-lg px-3.5 py-2.5 flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <AlertOctagon
                className="w-4 h-4 text-[#D97706] dark:text-amber-400 shrink-0"
                aria-hidden="true"
              />
              <span>
                <strong className="text-slate-900 dark:text-slate-100">تذكير العدسات اللاصقة: </strong>
                لا تؤخر الغسل؛ انزع العدسات برفق <strong>أثناء</strong> استمرار تدفق الماء.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tool 2: Thermal Burn Cooling Timer (20 min) */}
      {activeTool === 'thermal' && (
        <div className="p-4 sm:p-5 space-y-4 bg-amber-50/40 dark:bg-amber-950/20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#D97706] dark:text-amber-400">
                مؤقت تبريد الحروق الحرارية · AHA/ARC 2024 (20 دقيقة بماء جارٍ معتدل)
              </div>
              <div className="flex flex-wrap items-baseline gap-3">
                <span
                  data-testid="thermal-timer-display"
                  className="text-4xl font-bold font-mono tabular-nums text-[#D97706] dark:text-amber-400"
                >
                  {formatTimerSeconds(thermalRemaining)}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  ماء جارٍ معتدل البرودة (15–20 °C) · ممنوع الثلج أو معجون الأسنان
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  ensureAudioContext();
                  setThermalRunning((r) => !r);
                }}
                className={`h-10 px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  thermalRunning
                    ? 'bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white'
                    : 'bg-[#D97706] hover:bg-amber-700 text-white'
                }`}
              >
                {thermalRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>بدء التبريد (20 دقيقة)</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setThermalRunning(false);
                  setThermalRemaining(20 * 60);
                }}
                aria-label="إعادة ضبط مؤقت تبريد الحروق"
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة</span>
              </button>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-amber-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-[#D97706] transition-all duration-300"
              style={{ width: `${thermalProgress}%` }}
            />
          </div>

          <div className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 rounded-lg px-3.5 py-2.5">
            <strong className="text-slate-900 dark:text-slate-100">ملاحظة سريرية:</strong> التبريد بالماء الجاري المعتدل فعّال حتى خلال أول 3 ساعات من الإصابة. أوقف التبريد فوراً إذا بدأ المصاب بالارتجاف (خطر انخفاض الحرارة) وغطِّ الحرق بغلاف نظيف غير لاصق.
          </div>
        </div>
      )}

      {/* Tool 3: CPR Metronome (100-120 BPM + 30:2 + AED) */}
      {activeTool === 'cpr' && (
        <div className="p-4 sm:p-5 space-y-4 bg-red-50/40 dark:bg-red-950/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Live Visual Beat & Counter */}
            <div className="flex items-center gap-4">
              <div
                data-testid="cpr-beat-indicator"
                className={`w-16 h-16 rounded-xl border-2 flex flex-col items-center justify-center transition-transform duration-100 shrink-0 ${
                  cprBeatFlash
                    ? 'bg-[#DC2626] border-[#DC2626] text-white scale-105'
                    : 'bg-white dark:bg-slate-900 border-red-300 dark:border-red-700 text-[#DC2626] dark:text-red-400 scale-100'
                }`}
              >
                <span className="text-xl font-bold font-mono tabular-nums leading-none">
                  {cprCompression}
                </span>
                <span className="text-[10px] font-bold mt-1">/ 30</span>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold text-[#DC2626] dark:text-red-400">
                  منبه الإنعاش القلبي الرئوي (CPR Metronome) · AHA/ARC 2024
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {cprCompression === 30
                    ? 'أعطِ نفسين إنقاذيين (2 نفس) ثم استأنف الضغط فوراً!'
                    : cprRunning
                      ? `اضغط بقوة وسرعة — ${cprBpm} ضغطة/دقيقة (دورات مكتملة: ${cprCycles})`
                      : 'جاهز للبدء — القاعدة: 30 ضغطة : 2 نفس · عمق 5–6 سم'}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  معدل AHA المعتمد: 100–120 ضغطة/دقيقة · اسمح بارتداد الصدر الكامل بعد كل ضغطة.
                </div>
              </div>
            </div>

            {/* BPM Selector & Controls */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label="اختيار معدل ضغطات الإنعاش في الدقيقة"
                className="inline-flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {CPR_BPM_OPTIONS.map((bpm) => (
                  <button
                    key={bpm}
                    type="button"
                    onClick={() => setCprBpm(clampCprBpm(bpm))}
                    className={`h-8 px-2.5 rounded-md text-xs font-bold font-mono tabular-nums cursor-pointer ${
                      cprBpm === bpm
                        ? 'bg-[#0F172A] dark:bg-sky-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {bpm}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCprMuted((m) => !m)}
                aria-label={cprMuted ? 'تشغيل صوت المنبه' : 'كتم صوت المنبه'}
                className="h-10 w-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                {cprMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  ensureAudioContext();
                  setCprRunning((r) => !r);
                }}
                className={`h-10 px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  cprRunning
                    ? 'bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white'
                    : 'bg-[#DC2626] hover:bg-red-700 text-white'
                }`}
              >
                {cprRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>إيقاف المنبه</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>بدء إيقاع CPR</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCprRunning(false);
                  setCprCompression(0);
                  setCprCycles(0);
                }}
                aria-label="تصفير عداد الإنعاش القلبي"
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تصفير</span>
              </button>
            </div>
          </div>

          {/* AHA 2024 Parameters + AED Guide */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 rounded-lg p-3.5 space-y-1">
              <div className="font-bold text-[#DC2626] dark:text-red-400">
                معايير الضغطات الصدرية (AHA/ARC 2024)
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                القاعدة: <strong>30 ضغطة : 2 نفس</strong> · العمق:{' '}
                <strong className="font-mono">5–6 سم</strong> بمنتصف عظمة القص ·
                المعدل: <strong className="font-mono">100–120</strong>/دقيقة ·
                بدّل المُسعف كل دقيقتين (5 دورات) لتجنب الإرهاق.
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-900/60 rounded-lg p-3.5 space-y-1">
              <div className="font-bold text-[#0284C7] dark:text-sky-400 inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تعليمات استخدام جهاز الصدمات الآلي (AED)</span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                شغّل الجهاز فور وصوله واتبع أوامره الصوتية: جفّف الصدر، ثبّت
                اللاصقين (أعلى يمين الصدر + أسفل يسار الإبط)، أبعد الجميع أثناء
                التحليل والصدمة، واستأنف CPR فوراً بعدها.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tool 4: Special Chemical Exceptions & NIOSH IDLH Modal */}
      {exceptionsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="special-exceptions-title"
          className="no-print fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={onCloseExceptionsModal}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 bg-[#0F172A] text-white px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <FlaskConical
                  className="w-6 h-6 text-amber-400 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <h2
                    id="special-exceptions-title"
                    className="text-lg font-bold"
                  >
                    الاستثناءات الكيميائية الخاصة وقيم IDLH للغازات السامة
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    مواد لا يكفي فيها الغسل التقليدي بالماء أو يمنع فيها الماء · مراجع NIOSH / OSHA / CLEAPSS
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseExceptionsModal}
                aria-label="إغلاق نافذة الاستثناءات الكيميائية الخاصة"
                className="p-2 rounded-lg text-white/80 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Special Chemicals Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SPECIAL_CHEMICAL_EXCEPTIONS.map((exc) => (
                  <article
                    key={exc.id}
                    className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 bg-white dark:bg-slate-950/60"
                  >
                    <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {exc.nameAr}
                      </h3>
                      <span
                        dir="ltr"
                        className="font-mono text-xs font-bold text-[#DC2626] dark:text-red-400 shrink-0"
                      >
                        {exc.formula}
                      </span>
                    </div>

                    <div className="bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 rounded-lg p-3 text-xs">
                      <div className="font-bold text-[#0284C7] dark:text-sky-400">
                        الترياق أو العامل المعتمد:
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {exc.antidoteOrAgent}
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <strong className="text-slate-900 dark:text-slate-100">آلية الخطورة: </strong>
                      {exc.mechanismWarning}
                    </p>

                    <ol className="text-xs text-slate-800 dark:text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
                      {exc.protocolSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>

                    <div className="bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 rounded-lg p-2.5 text-xs font-semibold text-[#DC2626] dark:text-red-300">
                      {exc.prohibition}
                    </div>
                  </article>
                ))}
              </div>

              {/* NIOSH IDLH Gas Table & Delayed Pulmonary Edema Alert */}
              <section className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    قيم الخطورة الفورية على الحياة والصحة للغازات السامة (NIOSH IDLH)
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    IDLH (Immediately Dangerous to Life or Health): التركيز الذي يشكل خطراً قاتلاً فورياً ويمنع الدخول دونه بجهاز تنفس مستقل.
                  </p>
                </div>

                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3">الغاز السام</th>
                        <th className="px-4 py-3">الصيغة</th>
                        <th className="px-4 py-3">قيمة IDLH (NIOSH)</th>
                        <th className="px-4 py-3">الخطر الفوري</th>
                        <th className="px-4 py-3">المضاعفات المتأخرة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                      {IDLH_GAS_TABLE.map((gas) => (
                        <tr key={gas.formula} className="bg-white dark:bg-slate-900">
                          <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {gas.gasAr}
                          </td>
                          <td
                            dir="ltr"
                            className="px-4 py-3 font-mono font-bold text-[#0284C7] dark:text-sky-400 text-right whitespace-nowrap"
                          >
                            {gas.formula}
                          </td>
                          <td
                            dir="ltr"
                            className="px-4 py-3 font-mono tabular-nums font-bold text-[#DC2626] dark:text-red-400 text-right whitespace-nowrap"
                          >
                            {gas.idlhPpm} ppm
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                            {gas.immediateHazard}
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                            {gas.delayedRisk}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Delayed Pulmonary Edema Red Alert */}
                <div className="bg-red-50 dark:bg-red-950/35 border border-red-300 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
                  <AlertOctagon
                    className="w-5 h-5 text-[#DC2626] dark:text-red-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-[#DC2626] dark:text-red-400">
                      تحذير طبي حرج: خطر الوذمة الرئوية المتأخرة (Delayed Pulmonary Edema)
                    </div>
                    <p className="text-xs text-red-950 dark:text-red-100 leading-relaxed">
                      بعد استنشاق غازات مهيجة مثل <strong>الكلور (Cl₂)</strong> أو{' '}
                      <strong>الأمونيا (NH₃)</strong> أو أكاسيد النيتروجين، قد يبدو الطالب
                      مستقراً وطبيعياً بعد الخروج للهواء الطلق، ثم تتطور وذمة رئوية مهددة للحياة
                      بعد <strong>4 إلى 24 ساعة</strong>! لذلك يُمنع السماح له بمجهود بدني أو
                      العودة للفصل، ويلزم تحويله للمستشفى للمراقبة الطبية الإلزامية.
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
