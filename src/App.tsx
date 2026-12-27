import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookOpen,
  Briefcase,
  CalendarClock,
  Compass,
  Download,
  GraduationCap,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type {
  CareerData,
  GACommonData,
  GateMeta,
  NavTab,
  OfficialSyllabusData,
  PaperDataset,
  PersistedState,
} from './types';
import {
  THEME_KEY,
  createDefaultState,
  exportProgressJson,
  getTodayISO,
  loadPersistedState,
  parseImportedProgressJson,
  savePersistedState,
  updateStreakOnCompletion,
} from './utils/storage';
import { buildTemplatePaperDataset, getPaperShiftDate } from './utils/branchDefaults';
import { computeProgressStats } from './utils/progress';
import { DashboardView } from './components/DashboardView';
import { BlueprintView } from './components/BlueprintView';
import { SchedulerView } from './components/SchedulerView';
import { GAHubView } from './components/GAHubView';
import { ArchiveView } from './components/ArchiveView';
import { CareerHubView } from './components/CareerHubView';
import {
  GlobalSearchModal,
  MobileInstallBanner,
  OfflineIndicator,
  PWAInstallButton,
  ResetConfirmModal,
  SourceVerificationModal,
} from './components/Modals';
import { UpdatePopup } from './components/UpdateBanner';
import type { AppSectionMode, BTechDataset, BTechNavTab, BTechPersistedState } from './btechTypes';
import {
  createDefaultBTechState,
  loadActiveAppMode,
  loadBTechState,
  migrateBTechState,
  saveActiveAppMode,
  saveBTechState,
} from './utils/btech';
import { BTechDashboardView } from './components/btech/BTechDashboardView';
import { BTechSubjectsView } from './components/btech/BTechSubjectsView';
import { BTechPlannerView } from './components/btech/BTechPlannerView';
import { BTechStrategyView } from './components/btech/BTechStrategyView';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'blueprint', label: 'Syllabus & Blueprint', shortLabel: 'Blueprint', icon: BookOpen },
  { id: 'scheduler', label: 'Study Scheduler', shortLabel: 'Plan', icon: CalendarClock },
  { id: 'ga', label: 'GA & YouTube Hub', shortLabel: 'GA Hub', icon: GraduationCap },
  { id: 'archive', label: 'Papers Archive', shortLabel: 'Archive', icon: Archive },
  { id: 'career', label: 'Career & Govt Jobs', shortLabel: 'Career', icon: Briefcase },
];

const BTECH_NAV_ITEMS: { id: BTechNavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'My Progress', shortLabel: 'Progress', icon: LayoutDashboard },
  { id: 'subjects', label: 'My Subjects', shortLabel: 'Subjects', icon: Library },
  { id: 'planner', label: 'Exam Planner', shortLabel: 'Plan', icon: CalendarClock },
  { id: 'strategy', label: 'Exam Strategy', shortLabel: 'Strategy', icon: Compass },
];

export default function App() {
  const [meta, setMeta] = useState<GateMeta | null>(null);
  const [gaData, setGaData] = useState<GACommonData | null>(null);
  const [csDataset, setCsDataset] = useState<PaperDataset | null>(null);
  const [csSyllabus, setCsSyllabus] = useState<OfficialSyllabusData | null>(null);
  const [careerData, setCareerData] = useState<CareerData | null>(null);
  const [btechDataset, setBtechDataset] = useState<BTechDataset | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [appMode, setAppMode] = useState<AppSectionMode>(() => loadActiveAppMode());
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [btechState, setBtechState] = useState<BTechPersistedState>(() => loadBTechState());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [btechTab, setBtechTab] = useState<BTechNavTab>('dashboard');
  const [btechFocusSeed, setBtechFocusSeed] = useState<{ subjectId?: string; nonce: number }>({ nonce: 0 });
  const [searchSeed, setSearchSeed] = useState<{
    tab: NavTab;
    query: string;
    subTab?: 'syllabus' | 'blueprint';
    nonce: number;
  } | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const importInputRef = useRef<HTMLInputElement>(null);

  // Persist user progress cleanly (separate keys so GATE and B.Tech never collide)
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    saveBTechState(btechState);
  }, [btechState]);

  useEffect(() => {
    saveActiveAppMode(appMode);
  }, [appMode]);

  // Keep toast auto-dismissing
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Keyboard shortcut Ctrl/Cmd + K for global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearchModal((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setShowSearchModal(false);
        setShowVerification(false);
        setShowResetModal(false);
        setShowMobileDrawer(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load modular JSON datasets from /data/
  useEffect(() => {
    let active = true;
    async function loadAll() {
      try {
        const [metaRes, gaRes, csRes, syllabusRes, careerRes, btechRes] = await Promise.all([
          fetch('./data/gate2027_meta.json'),
          fetch('./data/ga_common.json'),
          fetch('./data/papers/cs.json'),
          fetch('./data/cs_syllabus_2027.json'),
          fetch('./data/career_exams.json'),
          fetch('./data/btech_cse_aktu.json'),
        ]);
        if (!metaRes.ok || !gaRes.ok || !csRes.ok || !syllabusRes.ok || !careerRes.ok || !btechRes.ok) {
          throw new Error('Failed to load one or more study data files.');
        }
        const [m, g, c, s, cr, bt] = await Promise.all([
          metaRes.json() as Promise<GateMeta>,
          gaRes.json() as Promise<GACommonData>,
          csRes.json() as Promise<PaperDataset>,
          syllabusRes.json() as Promise<OfficialSyllabusData>,
          careerRes.json() as Promise<CareerData>,
          btechRes.json() as Promise<BTechDataset>,
        ]);
        if (!active) return;
        setMeta(m);
        setGaData(g);
        setCsDataset(c);
        setCsSyllabus(s);
        setCareerData(cr);
        setBtechDataset(bt);
      } catch (err) {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load datasets.');
      }
    }
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        try {
          localStorage.setItem(THEME_KEY, 'dark');
        } catch {}
      } else {
        document.documentElement.classList.remove('dark');
        try {
          localStorage.setItem(THEME_KEY, 'light');
        } catch {}
      }
      return next;
    });
  }, []);

  // Sort papers with CS pinned first
  const orderedPapers = useMemo(() => {
    if (!meta) return [];
    return [...meta.papers].sort((a, b) => {
      if (a.flagship && !b.flagship) return -1;
      if (!a.flagship && b.flagship) return 1;
      return a.code.localeCompare(b.code);
    });
  }, [meta]);

  const primaryPaper = useMemo(
    () => meta?.papers.find((p) => p.code === state.primaryBranch) ?? meta?.papers[0] ?? null,
    [meta, state.primaryBranch]
  );

  const secondaryPaper = useMemo(() => {
    if (!meta || !state.secondaryBranch || state.secondaryBranch === state.primaryBranch) return null;
    return meta.papers.find((p) => p.code === state.secondaryBranch) ?? null;
  }, [meta, state.secondaryBranch, state.primaryBranch]);

  const activeDataset = useMemo<PaperDataset | null>(() => {
    if (!primaryPaper) return null;
    if (primaryPaper.code === 'CS' && csDataset) return csDataset;
    if (state.customBranchData[primaryPaper.code]) return state.customBranchData[primaryPaper.code];
    return buildTemplatePaperDataset(primaryPaper);
  }, [primaryPaper, csDataset, state.customBranchData]);

  const stats = useMemo(() => {
    if (!activeDataset || !gaData) return null;
    return computeProgressStats(activeDataset, gaData, state.completedTopicIds, state.completedGaIds);
  }, [activeDataset, gaData, state.completedTopicIds, state.completedGaIds]);

  const handleChangeBranch = (code: string) => {
    if (!meta) return;
    const shiftDate = getPaperShiftDate(meta, code);
    setState((prev) => ({
      ...prev,
      primaryBranch: code,
      secondaryBranch: prev.secondaryBranch === code ? '' : prev.secondaryBranch,
      selectedShiftDate: shiftDate,
    }));
    setToast(`Switched branch to ${code} · Shift date updated`);
  };

  const handleToggleTopic = (id: string) => {
    setState((prev) => {
      const nextVal = !prev.completedTopicIds[id];
      const streak = nextVal
        ? updateStreakOnCompletion(prev.streakDays, prev.lastStudyDate, getTodayISO())
        : { streakDays: prev.streakDays, lastStudyDate: prev.lastStudyDate };
      return {
        ...prev,
        completedTopicIds: { ...prev.completedTopicIds, [id]: nextVal },
        streakDays: streak.streakDays,
        lastStudyDate: streak.lastStudyDate,
      };
    });
  };

  const handleToggleGa = (id: string) => {
    setState((prev) => {
      const nextVal = !prev.completedGaIds[id];
      const streak = nextVal
        ? updateStreakOnCompletion(prev.streakDays, prev.lastStudyDate, getTodayISO())
        : { streakDays: prev.streakDays, lastStudyDate: prev.lastStudyDate };
      return {
        ...prev,
        completedGaIds: { ...prev.completedGaIds, [id]: nextVal },
        streakDays: streak.streakDays,
        lastStudyDate: streak.lastStudyDate,
      };
    });
  };

  const handleToggleSyllabusItem = (id: string) => {
    setState((prev) => {
      const nextVal = !prev.completedSyllabusIds[id];
      const streak = nextVal
        ? updateStreakOnCompletion(prev.streakDays, prev.lastStudyDate, getTodayISO())
        : { streakDays: prev.streakDays, lastStudyDate: prev.lastStudyDate };
      return {
        ...prev,
        completedSyllabusIds: { ...prev.completedSyllabusIds, [id]: nextVal },
        streakDays: streak.streakDays,
        lastStudyDate: streak.lastStudyDate,
      };
    });
  };

  const handleExportJson = () => {
    const base = JSON.parse(exportProgressJson(state)) as Record<string, unknown>;
    const content = JSON.stringify({ ...base, btechState }, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gate-btech-progress-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast('Exported GATE + B.Tech progress backup JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = parseImportedProgressJson(text);
    if (res.ok) {
      setState(res.state);
      try {
        const parsed = JSON.parse(text) as { btechState?: unknown };
        if (parsed?.btechState) {
          setBtechState(migrateBTechState(parsed.btechState));
        }
      } catch {
        // Older GATE-only backup — keep current B.Tech state untouched
      }
      setToast('Progress imported successfully.');
    } else {
      setToast(res.error);
    }
    e.target.value = '';
  };

  const handleUploadBranchJson = (paperCode: string, jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PaperDataset>;
      if (!parsed || !Array.isArray(parsed.topics) || parsed.topics.length === 0) {
        return { ok: false, message: 'JSON must include a non-empty "topics" array.' };
      }
      const nextDataset: PaperDataset = {
        code: paperCode,
        name: parsed.name ?? primaryPaper?.name ?? paperCode,
        isVerified: Boolean(parsed.isVerified),
        verification: parsed.verification ?? {
          title: `${paperCode} — Custom Uploaded PYQ JSON`,
          totalPdfs: 0,
          yearSpan: 'Custom Upload',
          totalPages: 0,
          totalSizeMb: 0,
          textPdfs: 0,
          scannedVisualAudits: [],
          uniqueQuestions: 0,
          denominatorSets: 0,
          deduplicationNote: 'Loaded locally from user-uploaded JSON file.',
          excludedMissingYears: [],
          gaTrackingNote: 'General Aptitude (15 marks) is tracked in the GA Hub.',
          recentEraSets: [],
        },
        momentum: parsed.momentum,
        archiveInventory: parsed.archiveInventory,
        syllabusRevision2027: parsed.syllabusRevision2027,
        topics: parsed.topics,
      };
      setState((prev) => ({
        ...prev,
        customBranchData: { ...prev.customBranchData, [paperCode]: nextDataset },
      }));
      return { ok: true, message: `Loaded ${parsed.topics.length} topics for ${paperCode} locally.` };
    } catch {
      return { ok: false, message: 'Invalid JSON file. Check syntax against /data/papers/template.json.' };
    }
  };

  const handleNavigate = (tab: NavTab, query?: string, subTab?: 'syllabus' | 'blueprint') => {
    setAppMode('gate');
    setActiveTab(tab);
    setShowMobileDrawer(false);
    if (query || subTab) {
      setSearchSeed({ tab, query: query ?? '', subTab, nonce: Date.now() });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchMode = (nextMode: AppSectionMode) => {
    setAppMode(nextMode);
    setShowMobileDrawer(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBTechNavigate = (tab: BTechNavTab, focusSubjectId?: string) => {
    setAppMode('btech');
    setBtechTab(tab);
    setShowMobileDrawer(false);
    if (focusSubjectId) {
      setBtechFocusSeed({ subjectId: focusSubjectId, nonce: Date.now() });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBTechSubject = (subjectId: string) => {
    setBtechState((prev) => {
      const exists = prev.selectedSubjectIds.includes(subjectId);
      const nextIds = exists
        ? prev.selectedSubjectIds.filter((id) => id !== subjectId)
        : [...prev.selectedSubjectIds, subjectId];
      return { ...prev, selectedSubjectIds: nextIds };
    });
  };

  const handleToggleBTechTopic = (topicId: string) => {
    setBtechState((prev) => ({
      ...prev,
      completedTopicIds: { ...prev.completedTopicIds, [topicId]: !prev.completedTopicIds[topicId] },
    }));
  };

  const handleToggleBTechExamSaver = (saverId: string) => {
    setBtechState((prev) => ({
      ...prev,
      completedExamSaverIds: {
        ...prev.completedExamSaverIds,
        [saverId]: !prev.completedExamSaverIds[saverId],
      },
    }));
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-[#0B1120]">
        <div className="max-w-md rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 p-6 text-center space-y-2">
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">Data Load Error</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!meta || !gaData || !primaryPaper || !activeDataset || !stats || !careerData || !btechDataset) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1120]">
        <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading GATE CS &amp; B.Tech Hub...
        </div>
      </div>
    );
  }

  const sidebarControls = (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
        <img
          src="./pwa-192x192.png"
          alt="GATE CS icon"
          className="h-9 w-9 rounded-lg shrink-0 border border-slate-200 dark:border-slate-700"
        />
        <div className="min-w-0">
          <span className="font-display text-base font-extrabold tracking-normal text-slate-900 dark:text-slate-100 whitespace-nowrap block leading-tight">
            GATE CS
          </span>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            GATE 2027 · B.Tech CSE
          </p>
        </div>
      </div>

      {/* Separate Section Switcher: GATE 2027 vs B.Tech CSE */}
      <div className="px-4 pt-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1" role="tablist" aria-label="Switch between GATE and B.Tech CSE sections">
          <button
            type="button"
            role="tab"
            aria-selected={appMode === 'gate'}
            onClick={() => handleSwitchMode('gate')}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              appMode === 'gate'
                ? 'bg-white dark:bg-slate-900 text-[#0F4C81] dark:text-blue-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            GATE 2027
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={appMode === 'btech'}
            onClick={() => handleSwitchMode('btech')}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              appMode === 'btech'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            B.Tech CSE
          </button>
        </div>
      </div>

      {/* Mode-specific selectors & nav */}
      {appMode === 'gate' ? (
        <>
          <div className="p-4 space-y-3 border-b border-slate-200 dark:border-slate-800">
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">Primary Paper (30 Branches)</span>
              <select
                value={state.primaryBranch}
                onChange={(e) => handleChangeBranch(e.target.value)}
                aria-label="Select primary GATE 2027 branch"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                {orderedPapers.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} — {p.name}
                    {p.flagship ? ' [Verified]' : p.isNew2027 ? ' [New 2027]' : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">Optional 2nd Paper</span>
              <select
                value={state.secondaryBranch}
                onChange={(e) => setState((prev) => ({ ...prev, secondaryBranch: e.target.value }))}
                aria-label="Select optional second GATE 2027 paper"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="">None selected</option>
                {orderedPapers
                  .filter((p) => p.code !== state.primaryBranch)
                  .map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code} — {p.name}
                      {primaryPaper.allowedSecondary.includes(p.code) ? ' (Recommended)' : ''}
                    </option>
                  ))}
              </select>
            </label>
          </div>

          <nav aria-label="GATE navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-blue-50 text-[#0F4C81] dark:bg-blue-950/50 dark:text-blue-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </>
      ) : (
        <>
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-1">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
              AKTU B.Tech CSE (NEP 2020)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug tabular-nums">
              Year {btechState.selectedYear} active · {btechState.selectedSubjectIds.length} subject{btechState.selectedSubjectIds.length === 1 ? '' : 's'} added
            </p>
          </div>

          <nav aria-label="B.Tech CSE navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
            {BTECH_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = btechTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleBTechNavigate(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </>
      )}

      {/* Utilities: PWA Install, Backup/Restore, Theme, Reset */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        <PWAInstallButton />

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Export
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Import
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-3.5 w-3.5 shrink-0" /> : <Moon className="h-3.5 w-3.5 shrink-0" />}
            {isDark ? 'Light' : 'Dark'}
          </button>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-2.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30 no-print">
        {sidebarControls}
      </aside>

      {/* Mobile Drawer */}
      {showMobileDrawer && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-label="Branch selector and settings menu"
          onClick={() => setShowMobileDrawer(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-slate-900 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowMobileDrawer(false)}
              className="absolute top-4 right-4 p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarControls}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Compact Sticky Top Header (52px on mobile, <=15% combined with bottom nav) */}
        <header className="sticky top-0 z-20 h-13 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setShowMobileDrawer(true)}
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open branch and settings menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {appMode === 'gate' ? (
                <>
                  <span className="sm:hidden">{primaryPaper.code}</span>
                  <span className="hidden sm:inline lg:hidden">GATE 27 · {primaryPaper.code}</span>
                  <span className="hidden lg:inline">GATE 2027 · {primaryPaper.code}</span>
                  <span className="hidden sm:inline text-slate-400 font-normal mx-1.5">/</span>
                  <span className="hidden sm:inline">{NAV_ITEMS.find((n) => n.id === activeTab)?.label}</span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">B.Tech CSE</span>
                  <span className="hidden sm:inline">B.Tech CSE · Year {btechState.selectedYear}</span>
                  <span className="hidden sm:inline text-slate-400 font-normal mx-1.5">/</span>
                  <span className="hidden sm:inline">{BTECH_NAV_ITEMS.find((n) => n.id === btechTab)?.label}</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 sm:px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Open global search"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline font-mono text-[10px] border border-slate-300 dark:border-slate-600 rounded px-1">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="lg:hidden min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <MobileInstallBanner />

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 lg:px-8 py-5 sm:py-6 pb-8 lg:pb-10">
          {/* Mobile quick section toggle (non-sticky so mobile sticky cap stays low) */}
          <div className="lg:hidden mb-4 grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1" role="tablist" aria-label="Switch section">
            <button
              type="button"
              role="tab"
              aria-selected={appMode === 'gate'}
              onClick={() => handleSwitchMode('gate')}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                appMode === 'gate'
                  ? 'bg-white dark:bg-slate-900 text-[#0F4C81] dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              GATE 2027
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={appMode === 'btech'}
              onClick={() => handleSwitchMode('btech')}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                appMode === 'btech'
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              B.Tech CSE
            </button>
          </div>

          {appMode === 'btech' && btechTab === 'dashboard' && (
            <BTechDashboardView
              dataset={btechDataset}
              state={btechState}
              onSelectYear={(year) => setBtechState((prev) => ({ ...prev, selectedYear: year }))}
              onToggleSubject={handleToggleBTechSubject}
              onNavigate={handleBTechNavigate}
            />
          )}

          {appMode === 'btech' && btechTab === 'subjects' && (
            <BTechSubjectsView
              key={`bt-sub-${btechFocusSeed.nonce}`}
              dataset={btechDataset}
              state={btechState}
              initialFocusSubjectId={btechFocusSeed.subjectId}
              onSelectYear={(year) => setBtechState((prev) => ({ ...prev, selectedYear: year }))}
              onToggleSubject={handleToggleBTechSubject}
              onToggleTopic={handleToggleBTechTopic}
              onToggleExamSaver={handleToggleBTechExamSaver}
              onSaveNote={(subjectId, note) =>
                setBtechState((prev) => ({
                  ...prev,
                  subjectNotes: { ...prev.subjectNotes, [subjectId]: note },
                }))
              }
            />
          )}

          {appMode === 'btech' && btechTab === 'planner' && (
            <BTechPlannerView
              key={`bt-plan-${btechFocusSeed.nonce}`}
              dataset={btechDataset}
              state={btechState}
              initialFocusSubjectId={btechFocusSeed.subjectId}
              onSetExamDate={(subjectId, dateIso) =>
                setBtechState((prev) => {
                  const nextDates = { ...prev.subjectExamDates };
                  if (dateIso) nextDates[subjectId] = dateIso;
                  else delete nextDates[subjectId];
                  const nextQuick = { ...prev.subjectQuickDays };
                  delete nextQuick[subjectId];
                  return { ...prev, subjectExamDates: nextDates, subjectQuickDays: nextQuick };
                })
              }
              onSetQuickDays={(subjectId, days) =>
                setBtechState((prev) => {
                  const nextDates = { ...prev.subjectExamDates };
                  delete nextDates[subjectId];
                  return {
                    ...prev,
                    subjectExamDates: nextDates,
                    subjectQuickDays: { ...prev.subjectQuickDays, [subjectId]: days },
                  };
                })
              }
              onClearSchedule={(subjectId) =>
                setBtechState((prev) => {
                  const nextDates = { ...prev.subjectExamDates };
                  const nextQuick = { ...prev.subjectQuickDays };
                  delete nextDates[subjectId];
                  delete nextQuick[subjectId];
                  return { ...prev, subjectExamDates: nextDates, subjectQuickDays: nextQuick };
                })
              }
              onToggleTopic={handleToggleBTechTopic}
              onToggleExamSaver={handleToggleBTechExamSaver}
              onNavigate={handleBTechNavigate}
            />
          )}

          {appMode === 'btech' && btechTab === 'strategy' && (
            <BTechStrategyView dataset={btechDataset} />
          )}

          {appMode === 'gate' && activeTab === 'dashboard' && (
            <DashboardView
              meta={meta}
              primaryPaper={primaryPaper}
              secondaryPaper={secondaryPaper}
              dataset={activeDataset}
              syllabusData={primaryPaper.code === 'CS' ? csSyllabus : null}
              completedSyllabusIds={state.completedSyllabusIds}
              stats={stats}
              targetDateIso={state.selectedShiftDate}
              streakDays={state.streakDays}
              onNavigate={handleNavigate}
              onOpenVerification={() => setShowVerification(true)}
            />
          )}

          {appMode === 'gate' && activeTab === 'blueprint' && (
            <BlueprintView
              key={searchSeed?.tab === 'blueprint' ? `bp-${searchSeed.nonce}` : `bp-${activeDataset.code}`}
              meta={meta}
              primaryPaper={primaryPaper}
              dataset={activeDataset}
              syllabusData={primaryPaper.code === 'CS' ? csSyllabus : null}
              completedTopicIds={state.completedTopicIds}
              completedSyllabusIds={state.completedSyllabusIds}
              bookmarkedTopicIds={state.bookmarkedTopicIds}
              topicNotes={state.topicNotes}
              syllabusNotes={state.syllabusNotes}
              initialQuery={searchSeed?.tab === 'blueprint' ? searchSeed.query : ''}
              initialSubTab={searchSeed?.tab === 'blueprint' && searchSeed.subTab ? searchSeed.subTab : 'syllabus'}
              onToggleComplete={handleToggleTopic}
              onToggleSyllabusItem={handleToggleSyllabusItem}
              onToggleBookmark={(id) =>
                setState((prev) => ({
                  ...prev,
                  bookmarkedTopicIds: {
                    ...prev.bookmarkedTopicIds,
                    [id]: !prev.bookmarkedTopicIds[id],
                  },
                }))
              }
              onSaveNote={(id, note) =>
                setState((prev) => ({
                  ...prev,
                  topicNotes: { ...prev.topicNotes, [id]: note },
                }))
              }
              onSaveSyllabusNote={(id, note) =>
                setState((prev) => ({
                  ...prev,
                  syllabusNotes: { ...prev.syllabusNotes, [id]: note },
                }))
              }
              onOpenVerification={() => setShowVerification(true)}
              onUploadBranchJson={handleUploadBranchJson}
            />
          )}

          {appMode === 'gate' && activeTab === 'scheduler' && (
            <SchedulerView
              dataset={activeDataset}
              gaData={gaData}
              targetDateIso={state.selectedShiftDate}
              dailyHours={state.dailyHours}
              targetMode={state.targetMode}
              prepLevel={state.prepLevel}
              showRetiredInPlan={state.showRetiredInPlan}
              completedTopicIds={state.completedTopicIds}
              completedGaIds={state.completedGaIds}
              onChangeTargetDate={(iso) => setState((prev) => ({ ...prev, selectedShiftDate: iso }))}
              onChangeDailyHours={(hours) => setState((prev) => ({ ...prev, dailyHours: hours }))}
              onChangeTargetMode={(mode) => setState((prev) => ({ ...prev, targetMode: mode }))}
              onChangePrepLevel={(level) => setState((prev) => ({ ...prev, prepLevel: level }))}
              onToggleShowRetired={(show) => setState((prev) => ({ ...prev, showRetiredInPlan: show }))}
              onToggleTopicComplete={handleToggleTopic}
            />
          )}

          {appMode === 'gate' && activeTab === 'ga' && (
            <GAHubView
              key={searchSeed?.tab === 'ga' ? `ga-${searchSeed.nonce}` : 'ga-default'}
              gaData={gaData}
              completedGaIds={state.completedGaIds}
              initialQuery={searchSeed?.tab === 'ga' ? searchSeed.query : ''}
              onToggleGaItem={handleToggleGa}
            />
          )}

          {appMode === 'gate' && activeTab === 'archive' && (
            <ArchiveView
              meta={meta}
              primaryPaper={primaryPaper}
              dataset={activeDataset}
            />
          )}

          {appMode === 'gate' && activeTab === 'career' && (
            <CareerHubView
              careerData={careerData}
              filters={state.careerFilters}
              onChangeFilters={(next) => setState((prev) => ({ ...prev, careerFilters: next }))}
            />
          )}
          {/* Guaranteed mobile scroll clearance above fixed bottom navigation bar */}
          <div className="h-28 lg:hidden shrink-0" aria-hidden="true" />
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (56px touch row + safe-area inset below) */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 min-h-14 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.4)] grid items-stretch pb-[env(safe-area-inset-bottom,0px)] no-print ${
          appMode === 'gate' ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {appMode === 'gate'
          ? NAV_ITEMS.filter((item) => item.id !== 'archive').map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex flex-col items-center justify-center h-14 gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0F4C81] dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })
          : BTECH_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = btechTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleBTechNavigate(item.id)}
                  className={`flex flex-col items-center justify-center h-14 gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
      </nav>

      {/* Modals & Status */}
      <SourceVerificationModal
        open={showVerification}
        onClose={() => setShowVerification(false)}
        dataset={activeDataset}
      />
      <ResetConfirmModal
        open={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={() => {
          if (appMode === 'btech') {
            setBtechState(createDefaultBTechState());
            setToast('B.Tech CSE progress has been reset (GATE untouched).');
          } else {
            setState(createDefaultState());
            setToast('GATE 2027 progress has been reset (B.Tech untouched).');
          }
        }}
      />
      <GlobalSearchModal
        open={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        dataset={activeDataset}
        gaData={gaData}
        careerData={careerData}
        onNavigate={handleNavigate}
      />
      <OfflineIndicator />
      <UpdatePopup />

      {toast && (
        <div
          role="status"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-5 right-5 z-50 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-medium shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
