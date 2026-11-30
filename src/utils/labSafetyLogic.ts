import { CHEMICAL_SDS_LIST } from '../data/chemicalsData';
import { CHECKLIST_TEMPLATES, SPILL_PROTOCOLS } from '../data/checklistsAndSpillsData';
import {
  FIRST_AID_PROTOCOLS,
  IDLH_GAS_TABLE,
  SPECIAL_CHEMICAL_EXCEPTIONS,
} from '../data/protocolsData';
import {
  ENGINEERING_SPECIFICATIONS,
  FIRST_AID_KIT_MANDATORY,
  OMANI_REGULATORY_FRAMEWORK,
  OMANI_SAFETY_RULES,
} from '../data/safetyRulesData';
import type {
  ChemicalSds,
  ChecklistFrequency,
  ChecklistStateRecord,
  CompatibilityResult,
  CustomSdsInput,
  FirstAidProtocol,
  GhsHazardType,
  IncidentReportInput,
  PhysicalState,
  ProtocolCategory,
  SavedIncidentReport,
  SdsHazardCategory,
  SearchResultItem,
  StorageGroupId,
} from '../types/labSafety';

/**
 * Normalizes Arabic & Latin text for forgiving instant search (handles alef/taa marbuta/subscripts).
 */
export function normalizeSearchText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ًٌٍَُِّْ]/g, '')
    .replace(/₀/g, '0')
    .replace(/₁/g, '1')
    .replace(/₂/g, '2')
    .replace(/₃/g, '3')
    .replace(/₄/g, '4')
    .replace(/₅/g, '5')
    .replace(/₆/g, '6')
    .replace(/₇/g, '7')
    .replace(/₈/g, '8')
    .replace(/₉/g, '9');
}

/**
 * Global instant search across first-aid protocols, special chemical exceptions/IDLH, chemicals (MSDS/SDS including custom records), spills, and Omani safety rules.
 */
export function searchGlobalSafety(
  rawQuery: string,
  customChemicals: ChemicalSds[] = []
): SearchResultItem[] {
  const query = normalizeSearchText(rawQuery);
  if (!query) return [];

  const results: SearchResultItem[] = [];

  for (const protocol of FIRST_AID_PROTOCOLS) {
    const haystack = normalizeSearchText(
      [
        protocol.title,
        protocol.shortTitle,
        protocol.subtitle,
        protocol.categoryLabel,
        protocol.standardsRef,
        ...protocol.keywords,
      ].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `proto-${protocol.id}`,
        title: protocol.title,
        subtitle: protocol.urgencyWindow,
        type: 'protocol',
        typeLabel: 'إسعاف أولي',
        tone: protocol.tone,
        targetTab: protocol.isSpillRedirect ? 'checklists' : 'triage',
        targetId: protocol.isSpillRedirect
          ? protocol.defaultSpillId || 'acid-spill'
          : protocol.id,
      });
    }
  }

  for (const exc of SPECIAL_CHEMICAL_EXCEPTIONS) {
    const haystack = normalizeSearchText(
      [exc.nameAr, exc.formula, exc.antidoteOrAgent, exc.mechanismWarning].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `exc-${exc.id}`,
        title: `${exc.nameAr} (${exc.formula})`,
        subtitle: exc.antidoteOrAgent,
        type: 'exception',
        typeLabel: 'استثناء كيميائي خاص',
        tone: 'emergency',
        targetTab: 'triage',
        targetId: exc.id,
      });
    }
  }

  for (const gas of IDLH_GAS_TABLE) {
    const haystack = normalizeSearchText(
      [gas.gasAr, gas.formula, 'idlh', `${gas.idlhPpm} ppm`, gas.delayedRisk].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `idlh-${gas.formula}`,
        title: `قيم IDLH — ${gas.gasAr} (${gas.formula}: ${gas.idlhPpm} ppm)`,
        subtitle: gas.delayedRisk,
        type: 'exception',
        typeLabel: 'قيم IDLH والغازات',
        tone: 'emergency',
        targetTab: 'triage',
        targetId: 'idlh-table',
      });
    }
  }

  const allChemicals = [...customChemicals, ...CHEMICAL_SDS_LIST];
  for (const chem of allChemicals) {
    const haystack = normalizeSearchText(
      [
        chem.nameAr,
        chem.nameEn,
        chem.manufacturer,
        chem.formula,
        chem.casNumber,
        chem.labType,
        chem.physicalStateLabel,
        chem.flashPoint ?? '',
        chem.phValue ?? '',
        ...chem.components,
        ...chem.keywords,
      ].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `chem-${chem.id}`,
        title:
          chem.formula && chem.formula !== chem.nameAr
            ? `${chem.nameAr} (${chem.formula})`
            : chem.nameAr,
        subtitle: `${chem.hazardLevel} · CAS ${chem.casNumber}`,
        type: 'chemical',
        typeLabel: chem.isIntaj
          ? 'صحيفة INTAJ SDS'
          : chem.isCustom
            ? 'صحيفة SDS مضافة'
            : 'صحيفة سلامة SDS',
        tone: chem.tone,
        targetTab: 'msds',
        targetId: chem.id,
      });
    }
  }

  for (const spill of SPILL_PROTOCOLS) {
    const haystack = normalizeSearchText(
      [spill.title, spill.materialExamples, ...spill.keywords].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `spill-${spill.id}`,
        title: spill.title,
        subtitle: spill.materialExamples,
        type: 'spill',
        typeLabel: 'بروتوكول انسكاب',
        tone: spill.tone,
        targetTab: 'checklists',
        targetId: spill.id,
      });
    }
  }

  for (const rule of OMANI_SAFETY_RULES) {
    const haystack = normalizeSearchText(
      [rule.title, rule.summary, rule.sectionLabel, ...rule.keywords].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `rule-${rule.id}`,
        title: rule.title,
        subtitle: rule.sectionLabel,
        type: 'safety',
        typeLabel: 'قواعد السلامة العُمانية',
        tone: 'safe',
        targetTab: 'safety',
        targetId: rule.id,
      });
    }
  }

  for (const entity of OMANI_REGULATORY_FRAMEWORK) {
    const haystack = normalizeSearchText(
      [
        entity.title,
        entity.roleTag,
        entity.cadenceOrChannel,
        entity.summary,
        entity.technicianAction,
      ].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `reg-${entity.id}`,
        title: entity.title,
        subtitle: entity.cadenceOrChannel,
        type: 'safety',
        typeLabel: 'الإطار التنظيمي العُماني',
        tone: entity.tone,
        targetTab: 'safety',
        targetId: entity.id,
      });
    }
  }

  for (const spec of ENGINEERING_SPECIFICATIONS) {
    const haystack = normalizeSearchText(
      [
        spec.domainLabel,
        spec.equipmentTitle,
        spec.standardSpec,
        spec.criticalDetail,
      ].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `eng-${spec.id}`,
        title: spec.equipmentTitle,
        subtitle: spec.domainLabel,
        type: 'safety',
        typeLabel: 'مواصفة هندسية',
        tone: spec.tone,
        targetTab: 'safety',
        targetId: spec.id,
      });
    }
  }

  for (const kitItem of FIRST_AID_KIT_MANDATORY) {
    const haystack = normalizeSearchText(
      [kitItem.title, kitItem.spec, kitItem.purpose, 'صيدلية', 'ansi', 'class b'].join(' ')
    );
    if (haystack.includes(query)) {
      results.push({
        id: `kit-${kitItem.id}`,
        title: kitItem.title,
        subtitle: kitItem.spec,
        type: 'safety',
        typeLabel: 'صيدلية الإسعافات (ANSI Class B)',
        tone: 'medical',
        targetTab: 'safety',
        targetId: kitItem.id,
      });
    }
  }

  return results.slice(0, 12);
}

export interface SdsFilterOptions {
  query: string;
  physicalState: 'all' | PhysicalState;
  hazardCategory: 'all' | SdsHazardCategory;
  source: 'all' | 'intaj' | 'general' | 'custom';
}

/**
 * Filters SDS chemical records by name, CAS number, components, physical state, hazard type, and source.
 */
export function filterSdsChemicals(
  chemicals: ChemicalSds[],
  options: SdsFilterOptions
): ChemicalSds[] {
  const q = normalizeSearchText(options.query);

  return chemicals.filter((chem) => {
    if (options.source === 'intaj' && !chem.isIntaj) return false;
    if (options.source === 'custom' && !chem.isCustom) return false;
    if (options.source === 'general' && (chem.isIntaj || chem.isCustom)) return false;

    if (
      options.physicalState !== 'all' &&
      chem.physicalState !== options.physicalState
    ) {
      return false;
    }

    if (
      options.hazardCategory !== 'all' &&
      !chem.hazardCategories.includes(options.hazardCategory)
    ) {
      return false;
    }

    if (!q) return true;

    const haystack = normalizeSearchText(
      [
        chem.nameAr,
        chem.nameEn,
        chem.manufacturer,
        chem.formula,
        chem.casNumber,
        chem.physicalStateLabel,
        chem.flashPoint ?? '',
        chem.phValue ?? '',
        ...chem.components,
        ...chem.ghsLabels,
        ...chem.keywords,
      ].join(' ')
    );
    return haystack.includes(q);
  });
}

/**
 * Validates user-submitted custom SDS form input without substituting hidden defaults.
 */
export function validateCustomSdsInput(
  input: CustomSdsInput
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.nameAr.trim()) {
    errors.nameAr = 'يرجى إدخال اسم المادة أو المنتج الكيميائي.';
  }
  if (!input.componentsText.trim()) {
    errors.componentsText = 'يرجى إدخال المكونات الكيميائية الرئيسية.';
  }
  if (input.section4FirstAid.trim().length < 10) {
    errors.section4FirstAid =
      'يرجى إدخال تعليمات الإسعاف الأولي (القسم ٤) بوضوح (10 أحرف على الأقل).';
  }
  if (input.section5Fire.trim().length < 6) {
    errors.section5Fire = 'يرجى تحديد وسيلة الإطفاء المناسبة (القسم ٥).';
  }
  if (input.section6Spill.trim().length < 6) {
    errors.section6Spill = 'يرجى توضيح إجراء احتواء الانسكاب (القسم ٦).';
  }
  if (input.section8Ppe.trim().length < 5) {
    errors.section8Ppe = 'يرجى ذكر معدات الوقاية الشخصية المطلوبة (القسم ٨).';
  }

  return errors;
}

/**
 * Builds a structured ChemicalSds record from a validated CustomSdsInput for localStorage persistence.
 */
export function buildCustomSdsRecord(input: CustomSdsInput): ChemicalSds {
  const name = input.nameAr.trim();
  const cas = input.casNumber.trim() || 'غير محدد';
  const manufacturer =
    input.manufacturer.trim() || 'مضاف محلياً بواسطة فني المختبر';

  const components = input.componentsText
    .split(/[\n،,]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const ppeList = input.section8Ppe
    .split(/[\n،,]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const hazardMeta: Record<
    SdsHazardCategory,
    {
      ghs: GhsHazardType[];
      label: string;
      storageGroup: StorageGroupId;
      tone: 'emergency' | 'warning';
      hazardLevel: ChemicalSds['hazardLevel'];
    }
  > = {
    flammable: {
      ghs: ['flammable', 'health'],
      label: 'مادة قابلة للاشتعال',
      storageGroup: 'flammables',
      tone: 'emergency',
      hazardLevel: 'عالي الخطورة',
    },
    corrosive: {
      ghs: ['corrosive', 'health'],
      label: 'مادة آكلة وحارقة',
      storageGroup: 'toxics',
      tone: 'emergency',
      hazardLevel: 'عالي الخطورة',
    },
    alkaline: {
      ghs: ['corrosive'],
      label: 'مادة قلوية كاوية',
      storageGroup: 'bases',
      tone: 'warning',
      hazardLevel: 'خطر كيميائي',
    },
    acidic: {
      ghs: ['corrosive', 'health'],
      label: 'مادة حمضية آكلة',
      storageGroup: 'acids',
      tone: 'warning',
      hazardLevel: 'خطر كيميائي',
    },
  };

  const meta = hazardMeta[input.hazardCategory];
  const flashOrPh = input.flashPointOrPh.trim();
  const looksLikePh = /ph/i.test(flashOrPh);

  return {
    id: `custom-sds-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nameAr: name,
    nameEn: name,
    manufacturer,
    isCustom: true,
    formula: cas !== 'غير محدد' ? cas : 'SDS',
    casNumber: cas,
    labType: 'مشترك',
    physicalState: input.physicalState,
    physicalStateLabel:
      input.physicalState === 'liquid' ? 'سائل' : 'صلب / مسحوق',
    concentration: 'حسب بطاقة المورد',
    components: components.length > 0 ? components : [input.componentsText.trim()],
    flashPoint: !looksLikePh && flashOrPh ? flashOrPh : undefined,
    phValue: looksLikePh && flashOrPh ? flashOrPh : undefined,
    hazardLevel: meta.hazardLevel,
    hazardCategories: [input.hazardCategory],
    tone: meta.tone,
    ghsHazards: meta.ghs,
    ghsLabels: [meta.label],
    washMinutes: input.washMinutes,
    washSpecialAlert:
      input.washMinutes === 30
        ? 'تنبيه خاص: تتطلب هذه المادة غسلاً مستمراً بالماء الجاري لمدة 30 دقيقة على الأقل مع النقل الطبي الفوري.'
        : undefined,
    storageGroup: meta.storageGroup,
    storageInstructions:
      'يُخزن في عبوته الأصلية المحكمة داخل الخزانة المخصصة وفق تصنيف الخطورة وبعيداً عن المواد المتنافرة.',
    incompatibilities: ['المواد المتنافرة وفق القسم ١٠ من صحيفة السلامة الأصلية'],
    ppeRequired: ppeList.length > 0 ? ppeList : [input.section8Ppe.trim()],
    firstAid: {
      eye: input.section4FirstAid.trim(),
      skin: `غسل فوري بالماء الجاري لمدة ${input.washMinutes} دقيقة على الأقل ونزع الملابس الملوثة. ${input.section4FirstAid.trim()}`,
      inhalation: 'نقل المصاب للهواء الطلق فوراً ومراقبة التنفس والاتصال بـ 9999 عند الضرورة.',
      ingestion: 'عدم تحفيز القيء نهائياً والاتصال بـ 9999 أو نقل المصاب للمستشفى مع إرفاق صحيفة SDS.',
      linkedProtocolId: 'eye-chemical-splash',
    },
    spillControl: input.section6Spill.trim(),
    fireControl: input.section5Fire.trim(),
    fatalWarning: `اتبع القسم ٤ (${input.washMinutes} دقيقة غسل) والقسم ٥ (${input.section5Fire.trim()}) بدقة، ولا تتصرف دون معدات الوقاية المطلوبة.`,
    keywords: [name, cas, manufacturer, ...components],
  };
}

/**
 * Returns triage clinical protocols grouped into the 3 standard categories (excludes spill-wizard redirect card).
 */
export function groupClinicalProtocolsByCategory(): Record<
  ProtocolCategory,
  FirstAidProtocol[]
> {
  const grouped: Record<ProtocolCategory, FirstAidProtocol[]> = {
    chemical: [],
    physical: [],
    biological: [],
  };

  for (const proto of FIRST_AID_PROTOCOLS) {
    if (proto.isSpillRedirect) continue;
    grouped[proto.category].push(proto);
  }

  return grouped;
}

/**
 * Clamps CPR metronome BPM to the AHA/ARC 2024 target range (100–120 compressions/min).
 */
export function clampCprBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 110;
  return Math.min(120, Math.max(100, Math.round(bpm)));
}

/**
 * Converts CPR BPM to beat interval in milliseconds.
 */
export function bpmToIntervalMs(bpm: number): number {
  const safeBpm = clampCprBpm(bpm);
  return Math.round(60000 / safeBpm);
}

/**
 * Advances a 30:2 CPR compression cycle (compressions 1..30, then breath cue on 30).
 */
export function advanceCprCycle(
  currentCompression: number,
  currentCycles: number
): { compression: number; cycles: number; isBreathCue: boolean } {
  const next = currentCompression >= 30 ? 1 : currentCompression + 1;
  const isBreathCue = next === 30;
  const cycles = isBreathCue ? currentCycles + 1 : currentCycles;
  return { compression: next, cycles, isBreathCue };
}

/**
 * Evaluates storage compatibility between two chemical storage groups according to Omani school lab safety standards.
 */
export function evaluateStorageCompatibility(
  groupA: StorageGroupId,
  groupB: StorageGroupId
): CompatibilityResult {
  if (groupA === groupB) {
    if (groupA === 'water-reactives') {
      return {
        level: 'caution',
        title: 'متوافقة مع ضوابط عزل صارمة ضد الرطوبة',
        explanation:
          'تُحفظ المعادن القلوية في نفس خزانة المواد المتفاعلة مع الماء، لكن كل فلز في عبوته المحكمة المغمورة بزيت البارافين الجاف.',
        omanRuleRef: 'دليل تخزين الكيماويات — خزانة المواد المتفاعلة مع الماء',
      };
    }
    return {
      level: 'compatible',
      title: 'تخزين متوافق في نفس المجموعة الكيميائية',
      explanation:
        'يمكن حفظ مواد هذه المجموعة معاً في نفس الخزانة المخصصة لها مع مراعاة الفصل الثانوي بين الأحماض المؤكسدة (مثل HNO₃) والأحماض العضوية.',
      omanRuleRef: 'دليل الأمن والسلامة في المختبرات المدرسية — قاعدة التجميع المتوافق',
    };
  }

  const pair = [groupA, groupB].sort().join('+');

  const incompatibleMap: Record<string, { explanation: string; ref: string }> = {
    'acids+bases': {
      explanation:
        'خطر تفاعل تعادل عنيف طارد للحرارة وتصاعد أبخرة سامة وأملاح متطايرة (مثل سحب NH₄Cl عند تجاور HCl و NH₃). يجب فصلهما في خزانتين مستقلتين تماماً.',
      ref: 'ممنوع تجاور الأحماض والقلويات في نفس الخزانة أو الصينية',
    },
    'acids+water-reactives': {
      explanation:
        'خطر انفجار واشتعال فوري! تتفاعل المعادن القلوية بعنف شديد مع الأحماض محررةً غاز الهيدروجين مع حرارة اشتعال عالية.',
      ref: 'فصل إلزامي بين الأحماض والفلزات النشطة',
    },
    'flammables+oxidizers': {
      explanation:
        'خطر حريق وانفجار تلقائي! المؤكسدات القوية (مثل HNO₃ و KMnO₄ و H₂O₂) تزود المواد القابلة للاشتعال بالأكسجين وتُشعلها بعنف.',
      ref: 'خزانة المؤكسدات منفصلة مادياً عن خزانة السوائل القابلة للاشتعال',
    },
    'oxidizers+water-reactives': {
      explanation:
        'خطر اشتعال وتفاعل انفجاري شديد عند أدنى تلامس بين المؤكسدات والفلزات القلوية.',
      ref: 'فصل تام في خزائن مستقلة',
    },
    'acids+flammables': {
      explanation:
        'أبخرة الأحماض المركزة تسبب تآكل العبوات وقد تتفاعل بعنف مع المذيبات العضوية وتسبب اشتعالاً؛ يجب حفظ القابلة للاشتعال في خزانتها المعدنية المقاومة للحريق.',
      ref: 'فصل السوائل القابلة للاشتعال في خزانة معتمدة مقاومة للحريق',
    },
    'bases+water-reactives': {
      explanation:
        'المحاليل القلوية المائية تحتوي على ماء يتفاعل بانفجار مع الصوديوم والبوتاسيوم الفلزي.',
      ref: 'عزل تام للمواد المتفاعلة مع الماء عن جميع المحاليل المائية',
    },
    'flammables+water-reactives': {
      explanation:
        'تفاعل الفلزات القلوية مع الرطوبة أو الكحولات يطلق الهيدروجين والحرارة مما يشعل المذيبات القابلة للاشتعال فوراً.',
      ref: 'فصل إلزامي بين خزانة الاشتعال وخزانة المتفاعلات مع الماء',
    },
    'acids+toxics': {
      explanation:
        'تفاعل الأحماض مع بعض المواد السامة (مثل السيانيدات أو الكبريتيدات أو الفورمالدهيد مع HCl) يطلق غازات قاتلة أو مسرطنة.',
      ref: 'خزانة السموم مقفلة ومفصولة عن الأحماض',
    },
    'oxidizers+toxics': {
      explanation:
        'تفاعل المؤكسدات مع المواد السامة العضوية (مثل الفورمالين) يولد حرارة وأبخرة سامة قابلة للاشتعال.',
      ref: 'فصل خزانة السموم عن خزانة المؤكسدات',
    },
    'toxics+water-reactives': {
      explanation:
        'يجب عزل المواد المتفاعلة مع الماء عن جميع المحاليل المائية والسموم لمنع تفاعلات الحرارة وتصاعد الأبخرة السامة.',
      ref: 'خزانة السموم مستقلة ومقفلة بمفتاح خاص',
    },
  };

  if (incompatibleMap[pair]) {
    return {
      level: 'incompatible',
      title: 'ممنوع التخزين معاً — خطر تفاعل كيميائي عنيف',
      explanation: incompatibleMap[pair].explanation,
      omanRuleRef: incompatibleMap[pair].ref,
    };
  }

  return {
    level: 'caution',
    title: 'يتطلب فصلاً في صواني احتواء ورفوف مستقلة',
    explanation:
      'لا يُنصح بتجاور هاتين المجموعتين على نفس الرف؛ يجب استخدام صواني احتواء ثانوية منفصلة ومراجعة صحيفة السلامة (SDS) لكل مادة.',
    omanRuleRef: 'قاعدة الفصل الثانوي — دليل تخزين المختبرات المدرسية',
  };
}

export interface ReadinessSummary {
  total: number;
  passed: number;
  issues: number;
  pending: number;
  readinessPercent: number;
  criticalIssuesCount: number;
}

/**
 * Computes live lab readiness metrics from checklist records for a given frequency (or all).
 */
export function calculateChecklistReadiness(
  records: Record<string, ChecklistStateRecord>,
  frequency?: ChecklistFrequency
): ReadinessSummary {
  const items = frequency
    ? CHECKLIST_TEMPLATES.filter((item) => item.frequency === frequency)
    : CHECKLIST_TEMPLATES;

  let passed = 0;
  let issues = 0;
  let pending = 0;
  let criticalIssuesCount = 0;

  for (const item of items) {
    const rec = records[item.id];
    const status = rec?.status ?? 'pending';
    if (status === 'pass') {
      passed += 1;
    } else if (status === 'issue') {
      issues += 1;
      if (item.critical) criticalIssuesCount += 1;
    } else {
      pending += 1;
    }
  }

  const total = items.length;
  const readinessPercent = total === 0 ? 0 : Math.round((passed / total) * 100);

  return {
    total,
    passed,
    issues,
    pending,
    readinessPercent,
    criticalIssuesCount,
  };
}

/**
 * Computes ANSI Z308.1-2021 Class B First-Aid Kit compliance percentage.
 */
export function calculateFirstAidKitCompliance(
  checkedMap: Record<string, boolean>
): { checked: number; total: number; percent: number } {
  const total = FIRST_AID_KIT_MANDATORY.length;
  const checked = FIRST_AID_KIT_MANDATORY.filter((i) =>
    Boolean(checkedMap[i.id])
  ).length;
  const percent = total === 0 ? 0 : Math.round((checked / total) * 100);
  return { checked, total, percent };
}

/**
 * Formats seconds into MM:SS with zero padding for tabular timer display.
 */
export function formatTimerSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Evaluates simulator answers and returns score summary and mastery tier in Arabic.
 */
export function evaluateSimulatorScore(
  correctCount: number,
  totalScenarios: number
): { percent: number; label: string; tone: 'safe' | 'warning' | 'emergency' } {
  const percent =
    totalScenarios <= 0 ? 0 : Math.round((correctCount / totalScenarios) * 100);

  if (percent >= 85) {
    return {
      percent,
      label: 'جاهزية استجابة متقدمة ومعتمدة',
      tone: 'safe',
    };
  }
  if (percent >= 60) {
    return {
      percent,
      label: 'جاهزية جيدة — يُوصى بمراجعة المحظورات القاتلة',
      tone: 'warning',
    };
  }
  return {
    percent,
    label: 'يحتاج إعادة تدريب فوري على بروتوكولات الطوارئ',
    tone: 'emergency',
  };
}

/**
 * Validates Omani school lab incident report input (for نظام طارئ).
 */
export function validateIncidentReport(
  input: IncidentReportInput
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.schoolName.trim()) {
    errors.schoolName = 'يرجى إدخال اسم المدرسة.';
  }
  if (!input.governorate.trim()) {
    errors.governorate = 'يرجى اختيار المحافظة التعليمية.';
  }
  if (!input.labType.trim()) {
    errors.labType = 'يرجى تحديد نوع المختبر.';
  }
  if (!input.incidentDate.trim()) {
    errors.incidentDate = 'يرجى تحديد تاريخ الحادث.';
  }
  if (!input.incidentTime.trim()) {
    errors.incidentTime = 'يرجى تحديد وقت الحادث.';
  }
  if (!input.incidentType.trim()) {
    errors.incidentType = 'يرجى اختيار نوع الحادث.';
  }
  if (!input.involvedMaterial.trim()) {
    errors.involvedMaterial = 'يرجى ذكر المادة الكيميائية أو الأداة/الجهاز المسبب.';
  }
  if (!Number.isFinite(input.injuredCount) || input.injuredCount < 0) {
    errors.injuredCount = 'عدد المصابين يجب أن يكون صفراً أو رقماً موجباً.';
  }
  if (input.actionsTaken.trim().length < 15) {
    errors.actionsTaken =
      'يرجى توثيق الإجراءات الإسعافية والوقائية المنفذة بوضوح (15 حرفاً على الأقل).';
  }
  if (!input.technicianName.trim()) {
    errors.technicianName = 'يرجى إدخال اسم فني المختبر المعدّ للتقرير.';
  }

  return errors;
}

/**
 * Generates a formatted Arabic summary ready to paste into the Omani MOE (طارئ) reporting portal.
 */
export function formatTareReportText(report: SavedIncidentReport): string {
  const lines: string[] = [
    `=== بلاغ حادث مخبري مدرسي (مرجع نظام طارئ: ${report.referenceCode}) ===`,
    `المدرسة: ${report.schoolName}`,
    `المحافظة التعليمية: ${report.governorate}`,
    `المختبر: ${report.labType}`,
  ];

  if (report.studentNameGrade && report.studentNameGrade.trim()) {
    lines.push(`اسم المصاب / الطالب والصف: ${report.studentNameGrade.trim()}`);
  }

  lines.push(
    `التاريخ والوقت: ${report.incidentDate} — الساعة ${report.incidentTime}`,
    `نوع الحادث: ${report.incidentType} | مستوى الخطورة: ${report.severity}`,
    `المادة الكيميائية أو الجهاز المسبب: ${report.involvedMaterial}`,
    `عدد المصابين: ${report.injuredCount}`
  );

  if (report.tourniquetTime && report.tourniquetTime.trim()) {
    lines.push(
      `[هام للتسليم الطبي] وقت وضع الرباط الضاغط (Tourniquet): الساعة ${report.tourniquetTime.trim()}`
    );
  }

  if (report.laserDetails && report.laserDetails.trim()) {
    lines.push(
      `[هام لطب العيون] بيانات الليزر / الإشعاع: ${report.laserDetails.trim()}`
    );
  }

  lines.push(
    `الاتصال بالدفاع المدني والإسعاف (9999): ${report.called9999 ? 'نعم' : 'لا'}`,
    `إبلاغ الصحة المدرسية/الممرض: ${report.notifiedHealthNurse ? 'نعم' : 'لا'}`,
    `الإجراءات الإسعافية والوقائية المنفذة:`,
    report.actionsTaken,
    `مُعدّ البلاغ (فني المختبر): ${report.technicianName}`
  );

  return lines.join('\n');
}

