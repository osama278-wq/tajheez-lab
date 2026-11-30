export type NavTabId =
  | 'dashboard'
  | 'triage'
  | 'safety'
  | 'msds'
  | 'checklists'
  | 'simulator';

export type SeverityTone = 'emergency' | 'warning' | 'safe' | 'medical';

export type ProtocolCategory = 'chemical' | 'physical' | 'biological';

export type TriageToolType = 'eyewash' | 'thermal' | 'cpr' | 'exceptions';

export interface BurnGradeInfo {
  grade: string;
  appearance: string;
  action: string;
}

export interface FirstAidProtocol {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  category: ProtocolCategory;
  categoryLabel: string;
  standardsRef: string;
  tone: SeverityTone;
  isTopSix: boolean;
  isSpillRedirect?: boolean;
  defaultSpillId?: string;
  urgencyWindow: string;
  recommendedTool?: TriageToolType;
  recommendedPresetMinutes?: number;
  sceneSafetyRamp: {
    summary: string;
    checklist: string[];
  };
  immediateSteps: {
    id: string;
    timeTag: string;
    title: string;
    detail: string;
  }[];
  burnGrades?: BurnGradeInfo[];
  washStationGuidance: {
    title: string;
    stationType: string;
    instructions: string[];
  };
  fatalProhibitions: string[];
  hospitalTransferBanner: {
    urgencyHeadline: string;
    criteria: string[];
  };
  keywords: string[];
}

export interface SpecialChemicalException {
  id: string;
  nameAr: string;
  formula: string;
  antidoteOrAgent: string;
  mechanismWarning: string;
  protocolSteps: string[];
  prohibition: string;
}

export interface IdlhGasEntry {
  gasAr: string;
  formula: string;
  idlhPpm: number;
  immediateHazard: string;
  delayedRisk: string;
}

export type GhsHazardType =
  | 'corrosive'
  | 'flammable'
  | 'oxidizer'
  | 'toxic'
  | 'health'
  | 'water-reactive';

export type PhysicalState = 'liquid' | 'solid';

export type SdsHazardCategory = 'flammable' | 'corrosive' | 'alkaline' | 'acidic';

export interface HazardRatingScore {
  system: 'HMIS' | 'NFPA';
  health: number;
  flammability: number;
  physical?: number;
}

export interface ChemicalSds {
  id: string;
  nameAr: string;
  nameEn: string;
  manufacturer: string;
  isIntaj?: boolean;
  isCustom?: boolean;
  formula: string;
  casNumber: string;
  labType: 'كيمياء' | 'أحياء' | 'فيزياء' | 'مشترك' | 'مختبر إنتاج / صناعي';
  physicalState: PhysicalState;
  physicalStateLabel: string;
  concentration: string;
  components: string[];
  flashPoint?: string;
  phValue?: string;
  rating?: HazardRatingScore;
  hazardLevel: 'عالي الخطورة' | 'خطر كيميائي' | 'تحذير متوسط';
  hazardCategories: SdsHazardCategory[];
  tone: 'emergency' | 'warning';
  ghsHazards: GhsHazardType[];
  ghsLabels: string[];
  washMinutes: 15 | 30;
  washSpecialAlert?: string;
  storageGroup: StorageGroupId;
  storageInstructions: string;
  incompatibilities: string[];
  ppeRequired: string[];
  firstAid: {
    eye: string;
    skin: string;
    inhalation: string;
    ingestion: string;
    linkedProtocolId: string;
  };
  spillControl: string;
  fireControl: string;
  fatalWarning: string;
  keywords: string[];
}

export interface CustomSdsInput {
  nameAr: string;
  manufacturer: string;
  casNumber: string;
  physicalState: PhysicalState;
  hazardCategory: SdsHazardCategory;
  washMinutes: 15 | 30;
  componentsText: string;
  flashPointOrPh: string;
  section4FirstAid: string;
  section5Fire: string;
  section6Spill: string;
  section8Ppe: string;
}

export type StorageGroupId =
  | 'acids'
  | 'bases'
  | 'flammables'
  | 'oxidizers'
  | 'water-reactives'
  | 'toxics';

export type CompatibilityLevel = 'compatible' | 'caution' | 'incompatible';

export interface CompatibilityResult {
  level: CompatibilityLevel;
  title: string;
  explanation: string;
  omanRuleRef: string;
}

export interface SafetyRuleItem {
  id: string;
  section: 'ppe' | 'stations' | 'extinguishers' | 'evacuation';
  sectionLabel: string;
  title: string;
  summary: string;
  correctPractice: string[];
  prohibitedPractice: string[];
  omanStandardRef: string;
  keywords: string[];
}

export interface OmaniRegulatoryEntity {
  id: string;
  title: string;
  roleTag: string;
  cadenceOrChannel: string;
  summary: string;
  responsibilities: string[];
  technicianAction: string;
  tone: SeverityTone;
}

export interface EngineeringSpecRow {
  id: string;
  domain: 'detection' | 'fire' | 'ventilation' | 'rescue' | 'evacuation';
  domainLabel: string;
  equipmentTitle: string;
  standardSpec: string;
  criticalDetail: string;
  verificationCheck: string;
  tone: SeverityTone;
}

export interface GhsGuideEntry {
  type: GhsHazardType;
  code: string;
  titleAr: string;
  meaning: string;
  labExamples: string;
  keyRule: string;
}

export interface FirstAidKitMandatoryItem {
  id: string;
  title: string;
  spec: string;
  purpose: string;
}

export interface FirstAidKitProhibitedItem {
  id: string;
  title: string;
  reason: string;
}

export interface ExtinguisherType {
  id: string;
  name: string;
  bandColor: string;
  bandHex: string;
  suitableFor: string[];
  notSuitableFor: string[];
  labUsageNote: string;
}

export type ChecklistFrequency = 'daily' | 'monthly' | 'term-annual';
export type ChecklistItemStatus = 'pending' | 'pass' | 'issue';

export interface ChecklistTemplateItem {
  id: string;
  frequency: ChecklistFrequency;
  category: string;
  title: string;
  verificationCriteria: string;
  critical: boolean;
}

export interface ChecklistStateRecord {
  status: ChecklistItemStatus;
  note: string;
  updatedAt?: string;
}

export interface SpillProtocol {
  id: string;
  shortLabel: string;
  title: string;
  materialExamples: string;
  tone: 'emergency' | 'warning';
  evacuationRadius: string;
  surfaceOnlyAlert?: string;
  ppe: string[];
  neutralizerOrAbsorbent: string;
  steps: string[];
  prohibitions: string[];
  disposalMethod: string;
  keywords: string[];
}

export interface SimulatorScenario {
  id: string;
  title: string;
  labContext: string;
  situation: string;
  linkedProtocolId: string;
  linkedSdsId?: string;
  standardRef: string;
  scientificKey: string;
  options: {
    id: string;
    text: string;
    isCorrect: boolean;
    severityIfWrong?: 'fatal' | 'moderate';
    feedback: string;
  }[];
}

export type IncidentSeverity = 'بسيط' | 'متوسط' | 'طارئ حرج';

export interface IncidentReportInput {
  schoolName: string;
  governorate: string;
  labType: string;
  studentNameGrade?: string;
  incidentDate: string;
  incidentTime: string;
  incidentType: string;
  severity: IncidentSeverity;
  involvedMaterial: string;
  sdsId?: string;
  injuredCount: number;
  actionsTaken: string;
  tourniquetTime?: string;
  laserDetails?: string;
  called9999: boolean;
  notifiedHealthNurse: boolean;
  technicianName: string;
}

export interface SavedIncidentReport extends IncidentReportInput {
  id: string;
  referenceCode: string;
  createdAt: string;
}

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'protocol' | 'chemical' | 'spill' | 'safety' | 'exception';
  typeLabel: string;
  tone: SeverityTone;
  targetTab: NavTabId;
  targetId: string;
}
