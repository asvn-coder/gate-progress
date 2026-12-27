import type {
  BTechDataset,
  BTechOverallProgress,
  BTechPersistedState,
  BTechPlanDay,
  BTechPlanItem,
  BTechSubject,
  BTechSubjectPlan,
  BTechSubjectProgress,
  BTechUrgency,
  BTechYearNumber,
} from '../btechTypes';

export const BTECH_STORAGE_KEY = 'btech_cse_aktu_state_v1';
export const APP_MODE_KEY = 'gate_or_btech_active_mode_v1';
export const BTECH_STATE_VERSION = 1;

export function createDefaultBTechState(): BTechPersistedState {
  return {
    version: BTECH_STATE_VERSION,
    selectedYear: 1,
    selectedSubjectIds: [],
    subjectExamDates: {},
    subjectQuickDays: {},
    dailyHours: 4,
    completedTopicIds: {},
    completedExamSaverIds: {},
    subjectNotes: {},
  };
}

export function migrateBTechState(raw: unknown): BTechPersistedState {
  const fallback = createDefaultBTechState();
  if (!raw || typeof raw !== 'object') return fallback;
  const src = raw as Partial<BTechPersistedState>;
  const year =
    src.selectedYear === 1 || src.selectedYear === 2 || src.selectedYear === 3 || src.selectedYear === 4
      ? src.selectedYear
      : fallback.selectedYear;
  const selectedSubjectIds = Array.isArray(src.selectedSubjectIds)
    ? Array.from(new Set(src.selectedSubjectIds.filter((x): x is string => typeof x === 'string' && x.length > 0)))
    : [];
  const subjectExamDates: Record<string, string> = {};
  if (src.subjectExamDates && typeof src.subjectExamDates === 'object') {
    for (const [k, v] of Object.entries(src.subjectExamDates)) {
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
        subjectExamDates[k] = v;
      }
    }
  }
  const subjectQuickDays: Record<string, number> = {};
  if (src.subjectQuickDays && typeof src.subjectQuickDays === 'object') {
    for (const [k, v] of Object.entries(src.subjectQuickDays)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= 180) {
        subjectQuickDays[k] = Math.round(v);
      }
    }
  }
  return {
    version: BTECH_STATE_VERSION,
    selectedYear: year,
    selectedSubjectIds,
    subjectExamDates,
    subjectQuickDays,
    dailyHours:
      typeof src.dailyHours === 'number' && Number.isFinite(src.dailyHours)
        ? Math.max(1, Math.min(14, src.dailyHours))
        : fallback.dailyHours,
    completedTopicIds:
      src.completedTopicIds && typeof src.completedTopicIds === 'object' ? { ...src.completedTopicIds } : {},
    completedExamSaverIds:
      src.completedExamSaverIds && typeof src.completedExamSaverIds === 'object'
        ? { ...src.completedExamSaverIds }
        : {},
    subjectNotes:
      src.subjectNotes && typeof src.subjectNotes === 'object' ? { ...src.subjectNotes } : {},
  };
}

export function loadBTechState(): BTechPersistedState {
  try {
    const raw = localStorage.getItem(BTECH_STORAGE_KEY);
    if (!raw) return createDefaultBTechState();
    return migrateBTechState(JSON.parse(raw));
  } catch {
    return createDefaultBTechState();
  }
}

export function saveBTechState(state: BTechPersistedState): void {
  try {
    localStorage.setItem(BTECH_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadActiveAppMode(): 'gate' | 'btech' {
  try {
    const v = localStorage.getItem(APP_MODE_KEY);
    return v === 'btech' ? 'btech' : 'gate';
  } catch {
    return 'gate';
  }
}

export function saveActiveAppMode(mode: 'gate' | 'btech'): void {
  try {
    localStorage.setItem(APP_MODE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

export function parseLocalDateIso(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function formatLocalDateIso(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeRawBTechDayDiff(targetDateIso: string, now: Date = new Date()): number | null {
  const target = parseLocalDateIso(targetDateIso);
  if (!target) return null;
  const diffMs =
    Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()) -
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round(diffMs / 86400000);
}

export function computeBTechDaysLeft(targetDateIso: string, now: Date = new Date()): number {
  const diff = computeRawBTechDayDiff(targetDateIso, now);
  if (diff === null) return 1;
  return Math.max(1, diff);
}

export function classifyBTechUrgency(daysLeft: number): {
  urgency: BTechUrgency;
  label: string;
  advice: string;
} {
  if (daysLeft <= 2) {
    return {
      urgency: 'emergency',
      label: 'Emergency · Exam Saver Only',
      advice:
        'Exam bilkul paas hai! Sirf Last-Minute Exam Saver (Must-Do) topics aur clean diagrams karo. Guaranteed questions pehle pakdo.',
    };
  }
  if (daysLeft <= 7) {
    return {
      urgency: 'urgent',
      label: 'Urgent · High-Priority Focus',
      advice:
        'Saare Last-Minute Exam Saver topics pehle finish karo, phir Unit 1–4 ke core topics (3.5-Unit Rule se 50+ marks target) cover karo.',
    };
  }
  if (daysLeft <= 21) {
    return {
      urgency: 'balanced',
      label: 'Balanced · Exam Saver + 5 Units',
      advice:
        'Pehle Exam Saver must-do pakdo, phir bache hue 5 units smoothly complete karo aur last 2 din PYQ revision rakho.',
    };
  }
  return {
    urgency: 'full',
    label: 'Full Prep · Complete 5-Unit Mastery',
    advice:
      'Kaafi time hai! Sabhi 5 units scratch se YouTube playlists ke sath cover karo, notes banao aur last week Exam Saver revise karo.',
  };
}

export function computeBTechSubjectProgress(
  subject: BTechSubject,
  completedTopicIds: Record<string, boolean>,
  completedExamSaverIds: Record<string, boolean>
): BTechSubjectProgress {
  const allUnitTopics = subject.units.flatMap((u) => u.topics);
  const unitTotal = allUnitTopics.length;
  const unitDone = allUnitTopics.filter((t) => completedTopicIds[t.id]).length;
  const unitPct = unitTotal > 0 ? Math.round((unitDone / unitTotal) * 100) : 0;

  const saverTotal = subject.examSaver.length;
  const saverDone = subject.examSaver.filter((s) => completedExamSaverIds[s.id]).length;
  const saverPct = saverTotal > 0 ? Math.round((saverDone / saverTotal) * 100) : 0;

  // Weight Exam Saver slightly higher (60% unit completion + 40% exam saver) since it drives exam passing/scoring
  const overallPct =
    unitTotal > 0 && saverTotal > 0
      ? Math.round(unitPct * 0.6 + saverPct * 0.4)
      : unitTotal > 0
        ? unitPct
        : saverPct;

  return {
    subjectId: subject.id,
    code: subject.code,
    name: subject.name,
    year: subject.year,
    credits: subject.credits,
    unitDone,
    unitTotal,
    unitPct,
    saverDone,
    saverTotal,
    saverPct,
    overallPct,
  };
}

export function computeBTechOverallProgress(
  dataset: BTechDataset,
  state: BTechPersistedState
): BTechOverallProgress {
  const selectedSet = new Set(state.selectedSubjectIds);
  const selectedSubjects = dataset.subjects.filter((s) => selectedSet.has(s.id));

  if (selectedSubjects.length === 0) {
    return {
      hasSelectedSubjects: false,
      selectedCount: 0,
      totalCredits: 0,
      unitDone: 0,
      unitTotal: 0,
      unitPct: 0,
      saverDone: 0,
      saverTotal: 0,
      saverPct: 0,
      overallPct: 0,
      bySubject: [],
    };
  }

  const bySubject = selectedSubjects.map((s) =>
    computeBTechSubjectProgress(s, state.completedTopicIds, state.completedExamSaverIds)
  );
  const totalCredits = bySubject.reduce((acc, s) => acc + s.credits, 0);
  const unitDone = bySubject.reduce((acc, s) => acc + s.unitDone, 0);
  const unitTotal = bySubject.reduce((acc, s) => acc + s.unitTotal, 0);
  const saverDone = bySubject.reduce((acc, s) => acc + s.saverDone, 0);
  const saverTotal = bySubject.reduce((acc, s) => acc + s.saverTotal, 0);

  const unitPct = unitTotal > 0 ? Math.round((unitDone / unitTotal) * 100) : 0;
  const saverPct = saverTotal > 0 ? Math.round((saverDone / saverTotal) * 100) : 0;
  const overallPct = Math.round(unitPct * 0.6 + saverPct * 0.4);

  return {
    hasSelectedSubjects: true,
    selectedCount: selectedSubjects.length,
    totalCredits,
    unitDone,
    unitTotal,
    unitPct,
    saverDone,
    saverTotal,
    saverPct,
    overallPct,
    bySubject,
  };
}

function formatDayLabel(offsetDays: number, now: Date): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  const datePart = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const weekday = d.toLocaleDateString('en-IN', { weekday: 'short' });
  if (offsetDays === 0) return `${datePart} (${weekday} · Today)`;
  if (offsetDays === 1) return `${datePart} (${weekday} · Tomorrow)`;
  return `${datePart} (${weekday})`;
}

export function formatExactExamDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function generateBTechSubjectPlan(
  subject: BTechSubject,
  state: BTechPersistedState,
  now: Date = new Date()
): BTechSubjectPlan {
  const examDateIso = state.subjectExamDates[subject.id];
  const quickDays = state.subjectQuickDays[subject.id];

  let daysLeft = 10;
  let isScheduleSet = false;
  let isPastDate = false;
  let isExamToday = false;
  let examDateLabel: string | undefined;
  let sourceLabel = 'Not set yet — pick Exam Date or Days Left';

  if (examDateIso) {
    const parsedTarget = parseLocalDateIso(examDateIso);
    const rawDiff = computeRawBTechDayDiff(examDateIso, now);
    if (parsedTarget && rawDiff !== null) {
      isScheduleSet = true;
      examDateLabel = formatExactExamDate(parsedTarget);
      if (rawDiff < 0) {
        isPastDate = true;
        daysLeft = 1;
        sourceLabel = `Past date (${examDateLabel}) — please pick an upcoming date`;
      } else if (rawDiff === 0) {
        isExamToday = true;
        daysLeft = 1;
        sourceLabel = `Exam is Today (${examDateLabel})`;
      } else {
        daysLeft = rawDiff;
        sourceLabel = `Exam Date: ${examDateLabel}`;
      }
    }
  } else if (typeof quickDays === 'number' && quickDays >= 1) {
    isScheduleSet = true;
    daysLeft = Math.min(180, Math.round(quickDays));
    const estimatedExam = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysLeft);
    examDateLabel = formatExactExamDate(estimatedExam);
    sourceLabel = `Time Limit: ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} (Exam ~${examDateLabel})`;
  }

  const { urgency, label: urgencyLabel, advice: urgencyAdvice } = classifyBTechUrgency(daysLeft);

  const saverItems: BTechPlanItem[] = subject.examSaver
    .slice()
    .sort((a, b) => Number(Boolean(b.guaranteed)) - Number(Boolean(a.guaranteed)))
    .map((item) => ({
      id: item.id,
      kind: 'saver',
      label: item.text,
      completed: Boolean(state.completedExamSaverIds[item.id]),
      guaranteed: item.guaranteed,
    }));

  const unitItemsPriority: BTechPlanItem[] = subject.units
    .filter((u) => (urgency === 'urgent' ? u.number <= 4 : true))
    .flatMap((u) =>
      u.topics.map((t) => ({
        id: t.id,
        kind: 'unit' as const,
        unitNumber: u.number,
        label: `Unit ${u.number}: ${t.text}`,
        completed: Boolean(state.completedTopicIds[t.id]),
      }))
    );

  let selectedItems: BTechPlanItem[];
  let skippedUnitsNote: string | undefined;

  if (urgency === 'emergency') {
    // Strictly Last-Minute Exam Saver items only — zero clutter!
    selectedItems = saverItems;
    skippedUnitsNote =
      'Time bahut kam hai (≤2 din) — extra topics hide kar diye gaye hain. Sirf Last-Minute Exam Saver aur diagrams par focus karo.';
  } else if (urgency === 'urgent') {
    // All Exam Saver items + core topics from Unit 1-4 (3.5-Unit Rule)
    selectedItems = [...saverItems, ...unitItemsPriority.slice(0, 8)];
    skippedUnitsNote =
      '3.5-Unit Rule active: Unit 5 optional rakha gaya hai jab tak Exam Saver aur Unit 1–4 na ho jayein.';
  } else if (urgency === 'balanced') {
    selectedItems = [...saverItems, ...unitItemsPriority];
  } else {
    // Full Prep: Unit 1-5 systematically first, then Exam Saver revision at end
    selectedItems = [...unitItemsPriority, ...saverItems];
  }

  const recommendedCount = selectedItems.length;
  const completedRecommendedCount = selectedItems.filter((i) => i.completed).length;

  // Spread across daysLeft cleanly (cap display array at 30 days so mobile UI never lags)
  const effectiveBuckets = Math.min(Math.max(1, daysLeft), 30, Math.max(1, selectedItems.length));
  const perDay = Math.ceil(selectedItems.length / effectiveBuckets);

  const days: BTechPlanDay[] = [];
  for (let i = 0; i < effectiveBuckets; i++) {
    const chunk = selectedItems.slice(i * perDay, (i + 1) * perDay);
    if (chunk.length === 0) break;
    let phase = 'Core Study';
    if (urgency === 'emergency') {
      phase = i === 0 ? 'Guaranteed Exam Saver' : 'Final Saver Revision';
    } else if (urgency === 'urgent') {
      phase = chunk.some((c) => c.kind === 'saver') ? 'Exam Saver Priority' : '3.5-Unit Core';
    } else if (urgency === 'balanced') {
      phase = chunk.some((c) => c.kind === 'saver') ? 'Exam Saver Foundation' : 'Unit Coverage';
    } else {
      phase = chunk.every((c) => c.kind === 'saver') ? 'Exam Saver Revision' : 'Deep 5-Unit Study';
    }

    days.push({
      dayNumber: i + 1,
      dateLabel: formatDayLabel(i, now),
      phase,
      items: chunk,
    });
  }

  return {
    subject,
    daysLeft,
    urgency,
    urgencyLabel,
    urgencyAdvice,
    sourceLabel,
    recommendedCount,
    completedRecommendedCount,
    days,
    skippedUnitsNote,
    isScheduleSet,
    isPastDate,
    isExamToday,
    examDateLabel,
  };
}

export function buildBTechYouTubeUrl(subjectName: string, channelName: string, topicHint?: string): string {
  const query = topicHint
    ? `${topicHint} ${subjectName} ${channelName} AKTU`
    : `${subjectName} ${channelName} full playlist AKTU`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function getSubjectsForYear(dataset: BTechDataset, year: BTechYearNumber): BTechSubject[] {
  return dataset.subjects.filter((s) => s.year === year);
}
