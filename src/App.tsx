import { useEffect, useMemo, useState } from 'react';
import { ChecklistsSpillsView } from './components/ChecklistsSpillsView';
import { DashboardView } from './components/DashboardView';
import { Emergency9999Modal } from './components/Emergency9999Modal';
import { EmergencyStickyBar } from './components/EmergencyStickyBar';
import { EmergencyWallPosterModal } from './components/EmergencyWallPosterModal';
import { EmsHandoverCardModal } from './components/EmsHandoverCardModal';
import { MsdsHubView } from './components/MsdsHubView';
import { NavigationRail } from './components/NavigationRail';
import { OmaniSafetyView } from './components/OmaniSafetyView';
import { SimulatorReportsView } from './components/SimulatorReportsView';
import { TriageView } from './components/TriageView';
import { CHEMICAL_SDS_LIST } from './data/chemicalsData';
import { CHECKLIST_TEMPLATES } from './data/checklistsAndSpillsData';
import { INITIAL_SAMPLE_REPORTS } from './data/simulatorData';
import type {
  ChemicalSds,
  ChecklistFrequency,
  ChecklistItemStatus,
  ChecklistStateRecord,
  FirstAidProtocol,
  IncidentReportInput,
  NavTabId,
  SavedIncidentReport,
  SearchResultItem,
} from './types/labSafety';
import { calculateChecklistReadiness } from './utils/labSafetyLogic';

const CHECKLIST_STORAGE_KEY = 'oman_lab_shield_checklists_v1';
const REPORTS_STORAGE_KEY = 'oman_lab_shield_reports_v1';
const CUSTOM_SDS_STORAGE_KEY = 'oman_lab_shield_custom_sds_v1';
const THEME_STORAGE_KEY = 'oman_lab_shield_theme_v1';

const DEFAULT_CHECKLIST_RECORDS: Record<string, ChecklistStateRecord> = {
  'daily-1': { status: 'pass', note: '' },
  'daily-2': { status: 'pass', note: '' },
  'daily-4': { status: 'pass', note: '' },
};

function loadChecklistState(): Record<string, ChecklistStateRecord> {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return DEFAULT_CHECKLIST_RECORDS;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {
    // Fallback to initial defaults
  }
  return DEFAULT_CHECKLIST_RECORDS;
}

function loadSavedReports(): SavedIncidentReport[] {
  try {
    const raw = window.localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!raw) return INITIAL_SAMPLE_REPORTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fallback to seed report
  }
  return INITIAL_SAMPLE_REPORTS;
}

function loadCustomChemicals(): ChemicalSds[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_SDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Ignore invalid storage
  }
  return [];
}

function loadInitialDarkMode(): boolean {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(loadInitialDarkMode);
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [selectedProtocolId, setSelectedProtocolId] =
    useState<string>('eye-chemical-splash');
  const [selectedChemicalId, setSelectedChemicalId] =
    useState<string>('intaj-wai-251-lc');
  const [chemicalExternalKey, setChemicalExternalKey] = useState(0);
  const [triageWashOverride, setTriageWashOverride] = useState<15 | 30 | undefined>(
    undefined
  );
  const [triageWashOverrideKey, setTriageWashOverrideKey] = useState(0);

  const [selectedSpillId, setSelectedSpillId] = useState<string>('acid-spill');
  const [checklistsInitialMode, setChecklistsInitialMode] = useState<
    'checklists' | 'spills'
  >('checklists');
  const [checklistsModeKey, setChecklistsModeKey] = useState(0);
  const [simulatorInitialMode, setSimulatorInitialMode] = useState<
    'simulator' | 'reports'
  >('simulator');
  const [simulatorModeKey, setSimulatorModeKey] = useState(0);
  const [prefilledIncidentType, setPrefilledIncidentType] = useState<
    string | undefined
  >(undefined);
  const [highlightedRuleId, setHighlightedRuleId] = useState<
    string | undefined
  >(undefined);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [wallPosterModalOpen, setWallPosterModalOpen] = useState(false);
  const [handoverPreviewReport, setHandoverPreviewReport] =
    useState<SavedIncidentReport | null>(null);
  const [exceptionsModalOpen, setExceptionsModalOpen] = useState(false);

  const [checklistRecords, setChecklistRecords] = useState<
    Record<string, ChecklistStateRecord>
  >(loadChecklistState);
  const [savedReports, setSavedReports] =
    useState<SavedIncidentReport[]>(loadSavedReports);
  const [customChemicals, setCustomChemicals] =
    useState<ChemicalSds[]>(loadCustomChemicals);

  // Sync Tailwind v4 .dark class on <html> and persist offline
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    try {
      window.localStorage.setItem(
        THEME_STORAGE_KEY,
        isDarkMode ? 'dark' : 'light'
      );
    } catch {
      // ignore quota
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CHECKLIST_STORAGE_KEY,
        JSON.stringify(checklistRecords)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [checklistRecords]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        REPORTS_STORAGE_KEY,
        JSON.stringify(savedReports)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedReports]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CUSTOM_SDS_STORAGE_KEY,
        JSON.stringify(customChemicals)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [customChemicals]);

  const dailyReadiness = useMemo(
    () => calculateChecklistReadiness(checklistRecords, 'daily'),
    [checklistRecords]
  );

  const linkedHandoverSds = useMemo(() => {
    if (!handoverPreviewReport?.sdsId) return undefined;
    return [...customChemicals, ...CHEMICAL_SDS_LIST].find(
      (c) => c.id === handoverPreviewReport.sdsId
    );
  }, [handoverPreviewReport, customChemicals]);

  const handleSelectProtocolFromDashboard = (protocol: FirstAidProtocol) => {
    if (protocol.isSpillRedirect) {
      setSelectedSpillId(protocol.defaultSpillId || 'acid-spill');
      setChecklistsInitialMode('spills');
      setChecklistsModeKey((k) => k + 1);
      setActiveTab('checklists');
    } else {
      setTriageWashOverride(undefined);
      setSelectedProtocolId(protocol.id);
      setActiveTab('triage');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSearchResult = (result: SearchResultItem) => {
    if (result.type === 'protocol') {
      if (result.targetTab === 'checklists') {
        setSelectedSpillId(result.targetId);
        setChecklistsInitialMode('spills');
        setChecklistsModeKey((k) => k + 1);
        setActiveTab('checklists');
      } else {
        setTriageWashOverride(undefined);
        setSelectedProtocolId(result.targetId);
        setActiveTab('triage');
      }
    } else if (result.type === 'exception') {
      setTriageWashOverride(undefined);
      setSelectedProtocolId(
        result.targetId === 'idlh-table'
          ? 'toxic-gas-inhalation'
          : 'chemical-skin-burn'
      );
      setActiveTab('triage');
      setExceptionsModalOpen(true);
    } else if (result.type === 'chemical') {
      setSelectedChemicalId(result.targetId);
      setChemicalExternalKey((k) => k + 1);
      setActiveTab('msds');
    } else if (result.type === 'spill') {
      setSelectedSpillId(result.targetId);
      setChecklistsInitialMode('spills');
      setChecklistsModeKey((k) => k + 1);
      setActiveTab('checklists');
    } else if (result.type === 'safety') {
      setHighlightedRuleId(result.targetId);
      setActiveTab('safety');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateChecklistItem = (
    itemId: string,
    status: ChecklistItemStatus,
    note = ''
  ) => {
    setChecklistRecords((prev) => ({
      ...prev,
      [itemId]: {
        status,
        note,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleResetFrequencyChecklist = (frequency: ChecklistFrequency) => {
    setChecklistRecords((prev) => {
      const next = { ...prev };
      for (const item of CHECKLIST_TEMPLATES) {
        if (item.frequency === frequency) {
          delete next[item.id];
        }
      }
      return next;
    });
  };

  const handleOpenIncidentReporter = (incidentType?: string) => {
    setPrefilledIncidentType(incidentType);
    setSimulatorInitialMode('reports');
    setSimulatorModeKey((k) => k + 1);
    setActiveTab('simulator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveIncidentReport = (
    input: IncidentReportInput
  ): SavedIncidentReport => {
    const seq = String(savedReports.length + 15).padStart(3, '0');
    const year = new Date().getFullYear();
    const created: SavedIncidentReport = {
      ...input,
      id: `rep-${Date.now()}`,
      referenceCode: `TARE-OM-${year}-${seq}`,
      createdAt: new Date().toISOString(),
    };
    setSavedReports((prev) => [created, ...prev]);
    return created;
  };

  const handleDeleteIncidentReport = (id: string) => {
    setSavedReports((prev) => prev.filter((r) => r.id !== id));
  };

  const handleAddCustomChemical = (record: ChemicalSds) => {
    setCustomChemicals((prev) => [record, ...prev]);
  };

  const handleDeleteCustomChemical = (id: string) => {
    setCustomChemicals((prev) => prev.filter((c) => c.id !== id));
  };

  const handleJumpToTriageWithWashMinutes = (
    protocolId: string,
    washMinutes: 15 | 30
  ) => {
    if (protocolId === 'chemical-spill-quick') {
      setChecklistsInitialMode('spills');
      setChecklistsModeKey((k) => k + 1);
      setActiveTab('checklists');
    } else {
      setSelectedProtocolId(protocolId);
      setTriageWashOverride(washMinutes);
      setTriageWashOverrideKey((k) => k + 1);
      setActiveTab('triage');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div className="app-shell-root min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col overflow-x-clip transition-colors">
        {/* Sticky Emergency Top Bar */}
        <EmergencyStickyBar
          customChemicals={customChemicals}
          isDarkMode={isDarkMode}
          onToggleTheme={() => setIsDarkMode((d) => !d)}
          onOpenWallPosterModal={() => setWallPosterModalOpen(true)}
          onGoHome={() => {
            setActiveTab('dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onImmediateFirstAid={() => {
            setActiveTab('triage');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenEmergencyModal={() => setEmergencyModalOpen(true)}
          onSelectSearchResult={handleSelectSearchResult}
        />

        {/* Main Layout Shell: RTL Right Sidebar (Desktop) / Top Strip (Mobile) + Viewport */}
        <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
          <NavigationRail
            activeTab={activeTab}
            onSelectTab={(tab) => {
              if (tab === 'checklists') {
                setChecklistsInitialMode('checklists');
              }
              if (tab === 'simulator') {
                setSimulatorInitialMode('simulator');
              }
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenWallPosterModal={() => setWallPosterModalOpen(true)}
            dailyReadinessPercent={dailyReadiness.readinessPercent}
            dailyIssuesCount={dailyReadiness.issues}
          />

          <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {activeTab === 'dashboard' && (
              <DashboardView
                onSelectProtocol={handleSelectProtocolFromDashboard}
                onSelectTab={(tab) => {
                  setActiveTab(tab);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                dailyReadiness={dailyReadiness}
                savedReportsCount={savedReports.length}
                totalChemicalsCount={
                  CHEMICAL_SDS_LIST.length + customChemicals.length
                }
                onOpenEmergencyModal={() => setEmergencyModalOpen(true)}
                onOpenWallPosterModal={() => setWallPosterModalOpen(true)}
              />
            )}

            {activeTab === 'triage' && (
              <TriageView
                selectedProtocolId={selectedProtocolId}
                onSelectProtocolId={(id) => {
                  setTriageWashOverride(undefined);
                  setSelectedProtocolId(id);
                }}
                washMinutesOverride={triageWashOverride}
                washOverrideKey={triageWashOverrideKey}
                exceptionsModalOpen={exceptionsModalOpen}
                onOpenExceptionsModal={() => setExceptionsModalOpen(true)}
                onCloseExceptionsModal={() => setExceptionsModalOpen(false)}
                onOpenSpillWizard={(spillId) => {
                  if (spillId) setSelectedSpillId(spillId);
                  setChecklistsInitialMode('spills');
                  setChecklistsModeKey((k) => k + 1);
                  setActiveTab('checklists');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenEmergencyModal={() => setEmergencyModalOpen(true)}
                onLogIncidentForProtocol={(incidentType) =>
                  handleOpenIncidentReporter(incidentType)
                }
              />
            )}

            {activeTab === 'safety' && (
              <OmaniSafetyView highlightedRuleId={highlightedRuleId} />
            )}

            {activeTab === 'msds' && (
              <MsdsHubView
                selectedChemicalId={selectedChemicalId}
                externalSelectKey={chemicalExternalKey}
                customChemicals={customChemicals}
                onSelectChemicalId={setSelectedChemicalId}
                onAddCustomChemical={handleAddCustomChemical}
                onDeleteCustomChemical={handleDeleteCustomChemical}
                onJumpToTriageWithWashMinutes={handleJumpToTriageWithWashMinutes}
                onOpenEmergencyModal={() => setEmergencyModalOpen(true)}
              />
            )}

            {activeTab === 'checklists' && (
              <ChecklistsSpillsView
                key={`checklists-${checklistsModeKey}`}
                initialMode={checklistsInitialMode}
                selectedSpillId={selectedSpillId}
                onSelectSpillId={setSelectedSpillId}
                checklistRecords={checklistRecords}
                onUpdateChecklistItem={handleUpdateChecklistItem}
                onResetFrequencyChecklist={handleResetFrequencyChecklist}
                onLogSpillIncident={(spillTitle) =>
                  handleOpenIncidentReporter(`انسكاب كيميائي (${spillTitle})`)
                }
              />
            )}

            {activeTab === 'simulator' && (
              <SimulatorReportsView
                key={`simulator-${simulatorModeKey}`}
                initialMode={simulatorInitialMode}
                prefilledIncidentType={prefilledIncidentType}
                customChemicals={customChemicals}
                savedReports={savedReports}
                onSaveIncidentReport={handleSaveIncidentReport}
                onDeleteIncidentReport={handleDeleteIncidentReport}
                onJumpToProtocol={(protocolId) => {
                  if (protocolId === 'chemical-spill-quick') {
                    setSelectedSpillId('mercury-spill');
                    setChecklistsInitialMode('spills');
                    setChecklistsModeKey((k) => k + 1);
                    setActiveTab('checklists');
                  } else {
                    setTriageWashOverride(undefined);
                    setSelectedProtocolId(protocolId);
                    setActiveTab('triage');
                  }
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onJumpToSds={(sdsId) => {
                  setSelectedChemicalId(sdsId);
                  setChemicalExternalKey((k) => k + 1);
                  setActiveTab('msds');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenHandoverPreview={(report) =>
                  setHandoverPreviewReport(report)
                }
              />
            )}
          </main>
        </div>

        {/* Persistent Site-Wide Footer (Light/Dark + Print-ready) */}
        <footer
          aria-label="تذييل حقوق النشر والسلامة"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 px-4 sm:px-6 transition-colors"
        >
          <div className="max-w-[1440px] mx-auto flex flex-col items-center justify-center gap-2 text-center">
            <p className="text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
              © ٢٠٢٦ الحقوق محفوظة - مختبر التكنولوجيا - مدرسة التجهيز العلمي الخاصة - مسقط
            </p>
            <div className="no-print flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                درع المختبر العُماني — دليل استرشادي يعمل دون إنترنت لفني المختبر المدرسي
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">
                •
              </span>
              <span>
                في الحالات الطارئة المهددة للحياة اتصل مباشرة بالرقم{' '}
                <strong className="font-mono text-[#DC2626] dark:text-red-400">
                  9999
                </strong>{' '}
                (الدفاع المدني والإسعاف)
              </span>
            </div>
          </div>
        </footer>

        {/* Emergency 9999 & Tare' Modal */}
        <Emergency9999Modal
          isOpen={emergencyModalOpen}
          onClose={() => setEmergencyModalOpen(false)}
          onOpenIncidentReporter={() => handleOpenIncidentReporter()}
        />
      </div>

      {/* Dedicated Sibling Printable Modals + A4 Print Sheets (outside .app-shell-root) */}
      <EmergencyWallPosterModal
        isOpen={wallPosterModalOpen}
        onClose={() => setWallPosterModalOpen(false)}
      />

      <EmsHandoverCardModal
        report={handoverPreviewReport}
        linkedSds={linkedHandoverSds}
        onClose={() => setHandoverPreviewReport(null)}
      />
    </>
  );
}
