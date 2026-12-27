import type { CareerFilterPrefs, PersistedState } from '../types';

export const STORAGE_KEY = 'gate2027_prep_hub_state_v1';
export const THEME_KEY = 'gate2027_theme_v1';
export const STATE_VERSION = 1;

export const DEFAULT_CAREER_FILTERS: CareerFilterPrefs = {
  branchFilter: 'all',
  stateFilter: 'all',
  deskPostsOnly: false,
  minGradPct: 60,
  userAge: 23,
  category: 'UR',
};

export function createDefaultState(): PersistedState {
  return {
    version: STATE_VERSION,
    primaryBranch: 'CS',
    secondaryBranch: '',
    selectedShiftDate: '2027-02-06',
    dailyHours: 5,
    targetMode: 'safe',
    prepLevel: 'intermediate',
    showRetiredInPlan: false,
    completedTopicIds: {},
    completedSyllabusIds: {},
    completedGaIds: {},
    topicNotes: {},
    syllabusNotes: {},
    bookmarkedTopicIds: {},
    streakDays: 0,
    lastStudyDate: '',
    careerFilters: { ...DEFAULT_CAREER_FILTERS },
    customBranchData: {},
  };
}

export function migrateState(raw: unknown): PersistedState {
  const fallback = createDefaultState();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  const src = raw as Partial<PersistedState>;
  return {
    version: STATE_VERSION,
    primaryBranch: typeof src.primaryBranch === 'string' && src.primaryBranch ? src.primaryBranch : fallback.primaryBranch,
    secondaryBranch: typeof src.secondaryBranch === 'string' ? src.secondaryBranch : fallback.secondaryBranch,
    selectedShiftDate: typeof src.selectedShiftDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(src.selectedShiftDate)
      ? src.selectedShiftDate
      : fallback.selectedShiftDate,
    dailyHours: typeof src.dailyHours === 'number' ? Math.max(1, Math.min(12, src.dailyHours)) : fallback.dailyHours,
    targetMode: src.targetMode === 'qualify' || src.targetMode === 'safe' || src.targetMode === 'top'
      ? src.targetMode
      : fallback.targetMode,
    prepLevel: src.prepLevel === 'beginner' || src.prepLevel === 'intermediate' || src.prepLevel === 'revision'
      ? src.prepLevel
      : fallback.prepLevel,
    showRetiredInPlan: Boolean(src.showRetiredInPlan),
    completedTopicIds: src.completedTopicIds && typeof src.completedTopicIds === 'object' ? { ...src.completedTopicIds } : {},
    completedSyllabusIds: src.completedSyllabusIds && typeof src.completedSyllabusIds === 'object' ? { ...src.completedSyllabusIds } : {},
    completedGaIds: src.completedGaIds && typeof src.completedGaIds === 'object' ? { ...src.completedGaIds } : {},
    topicNotes: src.topicNotes && typeof src.topicNotes === 'object' ? { ...src.topicNotes } : {},
    syllabusNotes: src.syllabusNotes && typeof src.syllabusNotes === 'object' ? { ...src.syllabusNotes } : {},
    bookmarkedTopicIds: src.bookmarkedTopicIds && typeof src.bookmarkedTopicIds === 'object' ? { ...src.bookmarkedTopicIds } : {},
    streakDays: typeof src.streakDays === 'number' && src.streakDays >= 0 ? src.streakDays : 0,
    lastStudyDate: typeof src.lastStudyDate === 'string' ? src.lastStudyDate : '',
    careerFilters: {
      branchFilter: src.careerFilters?.branchFilter === 'CS/IT' || src.careerFilters?.branchFilter === 'Any Graduate'
        ? src.careerFilters.branchFilter
        : 'all',
      stateFilter: src.careerFilters?.stateFilter === 'All India' || src.careerFilters?.stateFilter === 'Uttar Pradesh'
        ? src.careerFilters.stateFilter
        : 'all',
      deskPostsOnly: Boolean(src.careerFilters?.deskPostsOnly),
      minGradPct: typeof src.careerFilters?.minGradPct === 'number'
        ? Math.max(0, Math.min(90, src.careerFilters.minGradPct))
        : 60,
      userAge: typeof src.careerFilters?.userAge === 'number'
        ? Math.max(18, Math.min(50, src.careerFilters.userAge))
        : 23,
      category: src.careerFilters?.category === 'OBC' || src.careerFilters?.category === 'SC/ST' || src.careerFilters?.category === 'PwD'
        ? src.careerFilters.category
        : 'UR',
    },
    customBranchData: src.customBranchData && typeof src.customBranchData === 'object' ? { ...src.customBranchData } : {},
  };
}

export function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return migrateState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota issues
  }
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function updateStreakOnCompletion(prevStreak: number, lastDate: string, todayIso: string): { streakDays: number; lastStudyDate: string } {
  if (!lastDate) {
    return { streakDays: 1, lastStudyDate: todayIso };
  }
  if (lastDate === todayIso) {
    return { streakDays: Math.max(1, prevStreak), lastStudyDate: todayIso };
  }
  const prevMs = new Date(`${lastDate}T00:00:00`).getTime();
  const todayMs = new Date(`${todayIso}T00:00:00`).getTime();
  const diffDays = Math.round((todayMs - prevMs) / 86400000);
  if (diffDays === 1) {
    return { streakDays: prevStreak + 1, lastStudyDate: todayIso };
  }
  if (diffDays > 1) {
    return { streakDays: 1, lastStudyDate: todayIso };
  }
  return { streakDays: Math.max(1, prevStreak), lastStudyDate: lastDate };
}

export function exportProgressJson(state: PersistedState): string {
  return JSON.stringify(
    {
      app: 'GATE 2027 Prep Hub',
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2
  );
}

export function parseImportedProgressJson(jsonText: string): { ok: true; state: PersistedState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON file format.' };
    }
    const candidate = parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;
    if (!('primaryBranch' in candidate) && !('completedTopicIds' in candidate)) {
      return { ok: false, error: 'This file does not look like a GATE 2027 Prep Hub backup.' };
    }
    return { ok: true, state: migrateState(candidate) };
  } catch {
    return { ok: false, error: 'Could not parse JSON. Please select a valid backup file.' };
  }
}
