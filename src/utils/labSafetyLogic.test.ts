import assert from 'node:assert/strict';
import test from 'node:test';
import { CHEMICAL_SDS_LIST } from '../data/chemicalsData';
import { CHECKLIST_TEMPLATES, SPILL_PROTOCOLS } from '../data/checklistsAndSpillsData';
import {
  ENGINEERING_SPECIFICATIONS,
  FIRST_AID_KIT_MANDATORY,
  FIRST_AID_KIT_PROHIBITED,
  OMANI_REGULATORY_FRAMEWORK,
} from '../data/safetyRulesData';
import {
  advanceCprCycle,
  bpmToIntervalMs,
  buildCustomSdsRecord,
  calculateChecklistReadiness,
  calculateFirstAidKitCompliance,
  clampCprBpm,
  evaluateSimulatorScore,
  evaluateStorageCompatibility,
  filterSdsChemicals,
  formatTareReportText,
  formatTimerSeconds,
  groupClinicalProtocolsByCategory,
  normalizeSearchText,
  searchGlobalSafety,
  validateCustomSdsInput,
  validateIncidentReport,
} from './labSafetyLogic';
import type {
  CustomSdsInput,
  IncidentReportInput,
  SavedIncidentReport,
} from '../types/labSafety';

test('normalizeSearchText normalizes Arabic variants and chemical subscripts', () => {
  assert.equal(normalizeSearchText('حَمْضُ الكبريتيك'), 'حمض الكبريتيك');
  assert.equal(normalizeSearchText('H₂SO₄'), 'h2so4');
  assert.equal(normalizeSearchText('أمونيا'), 'امونيا');
});

test('searchGlobalSafety finds chemicals, protocols, special exceptions (HF/PEG), and IDLH gases', () => {
  const byFormula = searchGlobalSafety('H2SO4');
  assert.ok(byFormula.some((r) => r.type === 'chemical' && r.targetId === 'h2so4'));

  const byIntajCas = searchGlobalSafety('34411-42-2');
  assert.ok(
    byIntajCas.some((r) => r.type === 'chemical' && r.targetId === 'intaj-wzz-910l')
  );

  const byArabic = searchGlobalSafety('رذاذ عين');
  assert.ok(byArabic.some((r) => r.type === 'protocol' && r.targetId === 'eye-chemical-splash'));

  const byHf = searchGlobalSafety('غلوكونات الكالسيوم');
  assert.ok(byHf.some((r) => r.type === 'exception' && r.targetId === 'exc-hf'));

  const byIdlh = searchGlobalSafety('H2S');
  assert.ok(byIdlh.some((r) => r.type === 'exception' && r.targetId === 'idlh-table'));

  const byLaser = searchGlobalSafety('ليزر');
  assert.ok(byLaser.some((r) => r.type === 'protocol' && r.targetId === 'laser-uv-injury'));

  const byNeedlestick = searchGlobalSafety('HBV');
  assert.ok(byNeedlestick.some((r) => r.type === 'protocol' && r.targetId === 'bio-needlestick'));

  assert.deepEqual(searchGlobalSafety('   '), []);
});

test('INTAJ LLC (Nizwa Industrial City) 7 real SDS products are accurately encoded', () => {
  const intajList = CHEMICAL_SDS_LIST.filter((c) => c.isIntaj);
  assert.equal(intajList.length, 7);

  const wzz = intajList.find((c) => c.id === 'intaj-wzz-910l');
  assert.ok(wzz);
  assert.equal(wzz.casNumber, '34411-42-2');
  assert.equal(wzz.washMinutes, 30);
  assert.ok(wzz.washSpecialAlert?.includes('30 دقيقة'));

  const sodaAsh = intajList.find((c) => c.id === 'intaj-soda-ash');
  assert.ok(sodaAsh);
  assert.equal(sodaAsh.casNumber, '497-19-8');
  assert.equal(sodaAsh.physicalState, 'solid');
  assert.deepEqual(sodaAsh.rating, { system: 'HMIS', health: 2, flammability: 3, physical: 0 });

  const uic = intajList.find((c) => c.id === 'intaj-uic-ne-002f');
  assert.ok(uic);
  assert.equal(uic.casNumber, '67-56-1');
  assert.ok(uic.flashPoint?.includes('29.4'));
  assert.deepEqual(uic.rating, { system: 'NFPA', health: 2, flammability: 3 });

  const citric = intajList.find((c) => c.id === 'intaj-citric-acid');
  assert.ok(citric);
  assert.equal(citric.casNumber, '77-92-9');
  assert.ok(citric.phValue?.includes('1.7'));
  assert.deepEqual(citric.rating, { system: 'NFPA', health: 3, flammability: 1 });
  assert.ok(citric.spillControl.includes('CaO'));
});

test('filterSdsChemicals accurately filters by CAS, physical state, hazard category, and source', () => {
  const byCas = filterSdsChemicals(CHEMICAL_SDS_LIST, {
    query: '111-76-2',
    physicalState: 'all',
    hazardCategory: 'all',
    source: 'all',
  });
  assert.ok(byCas.some((c) => c.id === 'intaj-wms-4311'));
  assert.ok(byCas.some((c) => c.id === 'intaj-wai-251-lc'));

  const solidIntaj = filterSdsChemicals(CHEMICAL_SDS_LIST, {
    query: '',
    physicalState: 'solid',
    hazardCategory: 'all',
    source: 'intaj',
  });
  assert.equal(solidIntaj.length, 2);
  assert.ok(solidIntaj.some((c) => c.id === 'intaj-soda-ash'));
  assert.ok(solidIntaj.some((c) => c.id === 'intaj-citric-acid'));

  const flammableIntaj = filterSdsChemicals(CHEMICAL_SDS_LIST, {
    query: '',
    physicalState: 'liquid',
    hazardCategory: 'flammable',
    source: 'intaj',
  });
  assert.equal(flammableIntaj.length, 2);
  assert.ok(flammableIntaj.some((c) => c.id === 'intaj-wms-4311'));
  assert.ok(flammableIntaj.some((c) => c.id === 'intaj-uic-ne-002f'));

  const acidicAll = filterSdsChemicals(CHEMICAL_SDS_LIST, {
    query: '',
    physicalState: 'all',
    hazardCategory: 'acidic',
    source: 'all',
  });
  assert.ok(acidicAll.some((c) => c.id === 'intaj-citric-acid'));
  assert.ok(acidicAll.some((c) => c.id === 'hcl'));
});

test('validateCustomSdsInput and buildCustomSdsRecord handle custom SDS creation and global search', () => {
  const invalid: CustomSdsInput = {
    nameAr: '',
    manufacturer: '',
    casNumber: '',
    physicalState: 'liquid',
    hazardCategory: 'corrosive',
    washMinutes: 15,
    componentsText: '',
    flashPointOrPh: '',
    section4FirstAid: 'قصير',
    section5Fire: '',
    section6Spill: '',
    section8Ppe: '',
  };
  const errs = validateCustomSdsInput(invalid);
  assert.ok(errs.nameAr);
  assert.ok(errs.componentsText);
  assert.ok(errs.section4FirstAid);
  assert.ok(errs.section5Fire);
  assert.ok(errs.section6Spill);
  assert.ok(errs.section8Ppe);

  const valid: CustomSdsInput = {
    nameAr: 'محلول أمونيا مخبري 25%',
    manufacturer: 'مختبر المدرسة',
    casNumber: '1336-21-6',
    physicalState: 'liquid',
    hazardCategory: 'alkaline',
    washMinutes: 30,
    componentsText: 'Ammonia solution (25%)',
    flashPointOrPh: 'pH 11.6',
    section4FirstAid: 'غسل العين والجلد بالماء الجاري فوراً 30 دقيقة ونقل المصاب للهواء الطلق.',
    section5Fire: 'رذاذ الماء أو CO2 لتبريد العبوات',
    section6Spill: 'إخلاء المختبر وتشغيل الشفاط وامتصاص بوسادات كيميائية',
    section8Ppe: 'نظارات كيميائية، قفازات نتريل، خزانة سحب الغازات',
  };
  assert.deepEqual(validateCustomSdsInput(valid), {});

  const built = buildCustomSdsRecord(valid);
  assert.equal(built.isCustom, true);
  assert.equal(built.washMinutes, 30);
  assert.ok(built.washSpecialAlert);
  assert.equal(built.phValue, 'pH 11.6');

  const found = searchGlobalSafety('1336-21-6', [built]);
  assert.ok(found.some((r) => r.type === 'chemical' && r.targetId === built.id));
});

test('groupClinicalProtocolsByCategory organizes exactly 4 chemical, 5 physical, and 2 biological protocols', () => {
  const grouped = groupClinicalProtocolsByCategory();
  assert.equal(grouped.chemical.length, 4);
  assert.equal(grouped.physical.length, 5);
  assert.equal(grouped.biological.length, 2);
  assert.ok(grouped.chemical.every((p) => !p.isSpillRedirect));
});

test('CPR metronome helpers enforce AHA 2024 100-120 BPM range and 30:2 cycle logic', () => {
  assert.equal(clampCprBpm(80), 100);
  assert.equal(clampCprBpm(110), 110);
  assert.equal(clampCprBpm(145), 120);
  assert.equal(bpmToIntervalMs(120), 500);
  assert.equal(bpmToIntervalMs(100), 600);

  const step29 = advanceCprCycle(28, 0);
  assert.deepEqual(step29, { compression: 29, cycles: 0, isBreathCue: false });

  const step30 = advanceCprCycle(29, 0);
  assert.deepEqual(step30, { compression: 30, cycles: 1, isBreathCue: true });

  const wrap = advanceCprCycle(30, 1);
  assert.deepEqual(wrap, { compression: 1, cycles: 1, isBreathCue: false });
});

test('evaluateStorageCompatibility detects fatal incompatibilities symmetrically', () => {
  const acidBase = evaluateStorageCompatibility('acids', 'bases');
  const baseAcid = evaluateStorageCompatibility('bases', 'acids');
  assert.equal(acidBase.level, 'incompatible');
  assert.equal(baseAcid.level, 'incompatible');

  const flamOx = evaluateStorageCompatibility('flammables', 'oxidizers');
  assert.equal(flamOx.level, 'incompatible');

  const sameAcids = evaluateStorageCompatibility('acids', 'acids');
  assert.equal(sameAcids.level, 'compatible');

  const sameWaterReactive = evaluateStorageCompatibility('water-reactives', 'water-reactives');
  assert.equal(sameWaterReactive.level, 'caution');
});

test('calculateChecklistReadiness computes percentages and critical issues accurately', () => {
  const summary = calculateChecklistReadiness(
    {
      'daily-1': { status: 'pass', note: '' },
      'daily-2': { status: 'pass', note: '' },
      'daily-3': { status: 'issue', note: 'ضعف السحب' },
    },
    'daily'
  );

  assert.equal(summary.total, 6);
  assert.equal(summary.passed, 2);
  assert.equal(summary.issues, 1);
  assert.equal(summary.pending, 3);
  assert.equal(summary.criticalIssuesCount, 1);
  assert.equal(summary.readinessPercent, 33);
});

test('formatTimerSeconds formats countdown values cleanly', () => {
  assert.equal(formatTimerSeconds(900), '15:00');
  assert.equal(formatTimerSeconds(1200), '20:00');
  assert.equal(formatTimerSeconds(1800), '30:00');
  assert.equal(formatTimerSeconds(3600), '60:00');
  assert.equal(formatTimerSeconds(65), '01:05');
  assert.equal(formatTimerSeconds(0), '00:00');
});

test('evaluateSimulatorScore classifies readiness tiers correctly', () => {
  assert.equal(evaluateSimulatorScore(6, 6).tone, 'safe');
  assert.equal(evaluateSimulatorScore(4, 6).tone, 'warning');
  assert.equal(evaluateSimulatorScore(2, 6).tone, 'emergency');
});

test('validateIncidentReport catches missing required fields and accepts valid Omani report', () => {
  const emptyInput: IncidentReportInput = {
    schoolName: '',
    governorate: '',
    labType: '',
    incidentDate: '',
    incidentTime: '',
    incidentType: '',
    severity: 'متوسط',
    involvedMaterial: '',
    injuredCount: -1,
    actionsTaken: 'قصير',
    called9999: false,
    notifiedHealthNurse: false,
    technicianName: '',
  };

  const errors = validateIncidentReport(emptyInput);
  assert.ok(errors.schoolName);
  assert.ok(errors.governorate);
  assert.ok(errors.actionsTaken);
  assert.ok(errors.injuredCount);
  assert.ok(errors.technicianName);

  const validInput: IncidentReportInput = {
    schoolName: 'مدرسة جابر بن زيد',
    governorate: 'محافظة مسقط',
    labType: 'مختبر الكيمياء',
    incidentDate: '2026-11-30',
    incidentTime: '10:15',
    incidentType: 'رذاذ عين كيميائي',
    severity: 'طارئ حرج',
    involvedMaterial: 'هيدروكسيد الصوديوم 1M',
    injuredCount: 1,
    actionsTaken: 'تم غسل العين فوراً في محطة غسل العين لمدة 20 دقيقة متواصلة والتواصل مع 9999.',
    called9999: true,
    notifiedHealthNurse: true,
    technicianName: 'أ. خالد المعولي',
  };

  assert.deepEqual(validateIncidentReport(validInput), {});

  const saved: SavedIncidentReport = {
    ...validInput,
    id: 'test-1',
    referenceCode: 'TARE-OM-2026-099',
    createdAt: '2026-11-30T10:25:00.000Z',
  };

  const formatted = formatTareReportText(saved);
  assert.ok(formatted.includes('TARE-OM-2026-099'));
  assert.ok(formatted.includes('مدرسة جابر بن زيد'));
  assert.ok(formatted.includes('نعم'));
});

test('Tab 2 Omani regulatory framework, engineering specs, and ANSI Class B first-aid kit auditor are complete', () => {
  assert.equal(OMANI_REGULATORY_FRAMEWORK.length, 6);
  const cdaa = OMANI_REGULATORY_FRAMEWORK.find((e) => e.id === 'reg-cdaa');
  assert.ok(cdaa?.cadenceOrChannel.includes('كل سنتين'));
  const atad = OMANI_REGULATORY_FRAMEWORK.find((e) => e.id === 'reg-atad');
  assert.ok(atad?.title.includes('عتاد'));

  assert.equal(ENGINEERING_SPECIFICATIONS.length, 5);
  const detection = ENGINEERING_SPECIFICATIONS.find((e) => e.domain === 'detection');
  assert.ok(detection?.equipmentTitle.includes('كواشف الحرارة'));
  assert.ok(detection?.equipmentTitle.includes('كواشف الدخان'));
  const fire = ENGINEERING_SPECIFICATIONS.find((e) => e.domain === 'fire');
  assert.ok(fire?.standardSpec.includes('1 إلى 1.2'));
  const evac = ENGINEERING_SPECIFICATIONS.find((e) => e.domain === 'evacuation');
  assert.ok(evac?.equipmentTitle.includes('50×70'));

  assert.ok(FIRST_AID_KIT_MANDATORY.length >= 7);
  assert.equal(FIRST_AID_KIT_PROHIBITED.length, 5);

  const halfCompliance = calculateFirstAidKitCompliance({
    'kit-gloves': true,
    'kit-cpr-barrier': true,
    'kit-tourniquet': true,
    'kit-splint': true,
  });
  assert.equal(halfCompliance.checked, 4);
  assert.equal(halfCompliance.percent, 50);

  const searchAtad = searchGlobalSafety('عتاد');
  assert.ok(searchAtad.some((r) => r.targetTab === 'safety'));
  const searchVirkon = searchGlobalSafety('Virkon');
  assert.ok(searchVirkon.some((r) => r.type === 'spill' && r.targetId === 'biological-spill'));
});

test('Tab 4 checklists cover daily, monthly, and term-annual frequencies and Spill Wizard covers all 5 types', () => {
  assert.equal(
    CHECKLIST_TEMPLATES.filter((c) => c.frequency === 'daily').length,
    6
  );
  assert.equal(
    CHECKLIST_TEMPLATES.filter((c) => c.frequency === 'monthly').length,
    4
  );
  assert.equal(
    CHECKLIST_TEMPLATES.filter((c) => c.frequency === 'term-annual').length,
    4
  );

  const monthlyReady = calculateChecklistReadiness(
    { 'monthly-1': { status: 'pass', note: '' }, 'monthly-2': { status: 'pass', note: '' } },
    'monthly'
  );
  assert.equal(monthlyReady.readinessPercent, 50);

  assert.equal(SPILL_PROTOCOLS.length, 5);
  const spillIds = SPILL_PROTOCOLS.map((s) => s.id);
  assert.deepEqual(spillIds, [
    'acid-spill',
    'base-spill',
    'mercury-spill',
    'biological-spill',
    'broken-glass-spill',
  ]);
  const acid = SPILL_PROTOCOLS.find((s) => s.id === 'acid-spill');
  assert.ok(acid?.surfaceOnlyAlert?.includes('للأسطح'));
  const bio = SPILL_PROTOCOLS.find((s) => s.id === 'biological-spill');
  assert.ok(bio?.neutralizerOrAbsorbent.includes('Virkon 1%'));
  assert.ok(bio?.neutralizerOrAbsorbent.includes('15–30'));
  const glass = SPILL_PROTOCOLS.find((s) => s.id === 'broken-glass-spill');
  assert.ok(glass?.neutralizerOrAbsorbent.includes('ملاقط'));
  assert.ok(glass?.neutralizerOrAbsorbent.includes('جاروف'));
  assert.ok(glass?.neutralizerOrAbsorbent.includes('مقاومة للثقب'));
});

test('Tab 5 simulator includes all 6 realistic Omani school lab scenarios with scientific rationales', async () => {
  const { SIMULATOR_SCENARIOS } = await import('../data/simulatorData');
  assert.equal(SIMULATOR_SCENARIOS.length, 6);

  const ids = SIMULATOR_SCENARIOS.map((s) => s.id);
  assert.deepEqual(ids, [
    'sim-alkali-eye-lenses',
    'sim-electrical-shock',
    'sim-mercury-thermometer',
    'sim-intaj-wzz-910l',
    'sim-bio-needlestick',
    'sim-bunsen-burn',
  ]);

  const eyeLenses = SIMULATOR_SCENARIOS.find((s) => s.id === 'sim-alkali-eye-lenses');
  assert.ok(eyeLenses?.situation.includes('عدسات لاصقة'));
  assert.ok(eyeLenses?.options.some((o) => o.isCorrect && o.text.includes('10 ثوانٍ')));

  const wzz = SIMULATOR_SCENARIOS.find((s) => s.id === 'sim-intaj-wzz-910l');
  assert.equal(wzz?.linkedSdsId, 'intaj-wzz-910l');
  assert.ok(wzz?.options.some((o) => o.isCorrect && o.text.includes('30 دقيقة')));

  const bunsen = SIMULATOR_SCENARIOS.find((s) => s.id === 'sim-bunsen-burn');
  assert.ok(bunsen?.options.some((o) => o.isCorrect && o.text.includes('20 دقيقة')));

  for (const sc of SIMULATOR_SCENARIOS) {
    assert.ok(sc.options.length >= 3 && sc.options.length <= 4);
    assert.equal(sc.options.filter((o) => o.isCorrect).length, 1);
    assert.ok(sc.scientificKey.length > 20);
    assert.ok(sc.standardRef.length > 5);
  }
});

test('Tab 5 formatTareReportText embeds student/grade, tourniquet timestamp, and laser details cleanly', () => {
  const medicalReport: SavedIncidentReport = {
    id: 'rep-ems-1',
    referenceCode: 'TARE-OM-2026-105',
    schoolName: 'مدرسة الحسن بن هاشم',
    governorate: 'محافظة مسقط',
    labType: 'مختبر الفيزياء',
    studentNameGrade: 'مازن بن علي — الصف الثاني عشر / ٣',
    incidentDate: '2026-11-30',
    incidentTime: '11:05',
    incidentType: 'جرح زجاجي / شظايا',
    severity: 'طارئ حرج',
    involvedMaterial: 'INTAJ WZZ-910L — CAS 34411-42-2',
    sdsId: 'intaj-wzz-910l',
    injuredCount: 1,
    actionsTaken: 'غسل مستمر 30 دقيقة ووضع رباط ضاغط للسيطرة على النزيف الشرياني.',
    tourniquetTime: '11:08',
    laserDetails: 'ليزر ديود Class 3B — 532nm — 50mW',
    called9999: true,
    notifiedHealthNurse: true,
    technicianName: 'أ. حمد السيابي',
    createdAt: '2026-11-30T11:10:00.000Z',
  };

  const formatted = formatTareReportText(medicalReport);
  assert.ok(formatted.includes('مازن بن علي — الصف الثاني عشر / ٣'));
  assert.ok(formatted.includes('11:08'));
  assert.ok(formatted.includes('Tourniquet'));
  assert.ok(formatted.includes('532nm'));
  assert.ok(formatted.includes('TARE-OM-2026-105'));
});

