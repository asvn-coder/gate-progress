import type {
  GACommonData,
  GeneratedSchedule,
  PaperDataset,
  PrepLevel,
  StudyDayBlock,
  TargetMode,
  TimeBucket,
  TopicItem,
} from '../types';

export function computeDaysLeft(targetDateIso: string, now: Date = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [y, m, d] = targetDateIso.split('-').map(Number);
  if (!y || !m || !d) return 1;
  const target = new Date(y, m - 1, d).getTime();
  const diff = Math.ceil((target - today) / 86400000);
  return Math.max(1, diff);
}

export function classifyTimeBucket(daysLeft: number): {
  bucket: TimeBucket;
  bucketLabel: string;
  bucketDescription: string;
} {
  if (daysLeft <= 21) {
    return {
      bucket: 'emergency',
      bucketLabel: 'Emergency / Crunch (≤ 21 days)',
      bucketDescription:
        'Strict high-ROI mode: General Aptitude essentials + 11 "8/8 Recent" hits + top L1 active topics + rapid PYQ revision. Excludes L3, L4, cooling, and retired topics.',
    };
  }
  if (daysLeft <= 60) {
    return {
      bucket: 'short',
      bucketLabel: 'Short-Term Pass & Focus (22–60 days)',
      bucketDescription:
        'GA (15 marks) + all L1 Guaranteed Core + Rising L2/L3 topics (#23, #26, #33, #44, #47, #48) + PYQ & mock test blocks.',
    };
  }
  if (daysLeft <= 120) {
    return {
      bucket: 'medium',
      bucketLabel: 'Medium-Term Strong Score (61–120 days)',
      bucketDescription:
        'GA + L1 + L2 + L3 Active (skipping retired topics) + weekly full-length mocks & structured revision cycles.',
    };
  }
  return {
    bucket: 'long',
    bucketLabel: 'Long-Term Mastery (121+ days)',
    bucketDescription:
      'Complete revised 2027 syllabus across active levels + multi-round spaced revision + full PYQ & mock test calendar.',
  };
}

function getLevelMultiplier(prepLevel: PrepLevel): number {
  if (prepLevel === 'beginner') return 1.2;
  if (prepLevel === 'revision') return 0.5;
  return 1.0;
}

const RISING_SHORT_TERM_RANKS = new Set([23, 26, 33, 44, 47, 48]);

export function selectTopicsForSchedule(
  allTopics: TopicItem[],
  bucket: TimeBucket,
  targetMode: TargetMode,
  showRetired: boolean
): { selected: TopicItem[]; excludedCount: number } {
  const nonRetiredPool = showRetired ? allTopics : allTopics.filter((t) => !t.retired);
  let filtered: TopicItem[] = [];

  if (bucket === 'emergency') {
    filtered = nonRetiredPool.filter(
      (t) =>
        (t.recent8of8 || (t.level === 'L1' && t.momentum !== 'cooling')) &&
        t.level !== 'L3' &&
        t.level !== 'L4' &&
        t.level !== 'L5' &&
        !t.inactiveWatchlist
    );
    if (targetMode === 'qualify') {
      filtered = filtered.filter((t) => t.recent8of8 || t.chancePct >= 90);
    }
  } else if (bucket === 'short') {
    if (targetMode === 'qualify') {
      filtered = nonRetiredPool.filter((t) => t.recent8of8 || t.level === 'L1');
    } else {
      filtered = nonRetiredPool.filter(
        (t) => t.level === 'L1' || t.recent8of8 || RISING_SHORT_TERM_RANKS.has(t.rank)
      );
    }
  } else if (bucket === 'medium') {
    if (targetMode === 'qualify') {
      filtered = nonRetiredPool.filter((t) => t.level === 'L1' || t.level === 'L2' || t.recent8of8);
    } else {
      filtered = nonRetiredPool.filter(
        (t) => t.level === 'L1' || t.level === 'L2' || t.level === 'L3' || (showRetired && t.retired)
      );
    }
  } else {
    filtered = targetMode === 'qualify'
      ? nonRetiredPool.filter((t) => t.level === 'L1' || t.level === 'L2' || t.recent8of8)
      : [...nonRetiredPool];
  }

  // Sort by highest ROI first: 8/8 recent, then level rank, then chance %, then rising momentum
  const levelScore = (lvl: string) => (lvl === 'L1' ? 4 : lvl === 'L2' ? 3 : lvl === 'L3' ? 2 : 1);
  filtered.sort((a, b) => {
    if (a.retired !== b.retired) return a.retired ? 1 : -1;
    if (a.recent8of8 !== b.recent8of8) return a.recent8of8 ? -1 : 1;
    if (levelScore(a.level) !== levelScore(b.level)) return levelScore(b.level) - levelScore(a.level);
    if (b.chancePct !== a.chancePct) return b.chancePct - a.chancePct;
    return (b.momentumDeltaPp ?? 0) - (a.momentumDeltaPp ?? 0);
  });

  return {
    selected: filtered,
    excludedCount: allTopics.length - filtered.length,
  };
}

export function generateAdaptiveSchedule(params: {
  dataset: PaperDataset;
  gaData: GACommonData;
  targetDateIso: string;
  dailyHours: number;
  targetMode: TargetMode;
  prepLevel: PrepLevel;
  showRetired: boolean;
  completedTopicIds: Record<string, boolean>;
  completedGaIds: Record<string, boolean>;
  now?: Date;
}): GeneratedSchedule {
  const {
    dataset,
    gaData,
    targetDateIso,
    dailyHours,
    targetMode,
    prepLevel,
    showRetired,
    completedTopicIds,
    completedGaIds,
    now = new Date(),
  } = params;

  const daysLeft = computeDaysLeft(targetDateIso, now);
  const safeDailyHours = Math.max(1, Math.min(12, dailyHours));
  const totalAvailableHours = daysLeft * safeDailyHours;
  const { bucket, bucketLabel, bucketDescription } = classifyTimeBucket(daysLeft);
  const mult = getLevelMultiplier(prepLevel);

  const { selected, excludedCount } = selectTopicsForSchedule(dataset.topics, bucket, targetMode, showRetired);

  type QueueItem = StudyDayBlock['items'][number];
  const queue: QueueItem[] = [];

  // Put essential GA blocks up front with realistic packing hours
  const gaSections = bucket === 'emergency'
    ? gaData.sections.filter((s) => s.id === 'ga-quant' || s.id === 'ga-analytical')
    : gaData.sections;

  gaSections.forEach((sec) => {
    const done = sec.items.every((i) => completedGaIds[i.id]);
    const baseGaHrs = sec.id === 'ga-quant' ? 3 : 2;
    const hrs = Math.max(1, Math.round((bucket === 'emergency' ? Math.min(2, baseGaHrs) : baseGaHrs) * mult * 10) / 10);
    queue.push({
      id: `ga-sec-${sec.id}`,
      label: `GA: ${sec.name}`,
      sublabel: `${sec.items.length} syllabus areas · 15 marks pool`,
      hours: hrs,
      kind: 'ga',
      completed: done,
    });
  });

  // Core topics queue
  selected.forEach((t) => {
    const baseHrs = t.estHours > 0 ? t.estHours : 2;
    const hrs = Math.max(1, Math.round(baseHrs * mult * 10) / 10);
    queue.push({
      id: t.id,
      label: `#${t.rank} ${t.title}`,
      sublabel: `${t.subject}${t.totalSets > 0 ? ` · ${t.hits}/${t.totalSets} sets (${t.chancePct}%)` : ''}`,
      hours: hrs,
      kind: 'topic',
      completed: Boolean(completedTopicIds[t.id]),
      level: t.level,
      recent8of8: t.recent8of8,
    });
  });

  const totalWorkHours = Math.round(queue.reduce((s, q) => s + q.hours, 0));
  const pendingQueue = queue.filter((q) => !q.completed);
  const remainingWorkHours = Math.round(pendingQueue.reduce((s, q) => s + q.hours, 0));

  const projectedCoveragePct = remainingWorkHours === 0
    ? 100
    : Math.min(100, Math.round(((totalWorkHours - remainingWorkHours + Math.min(remainingWorkHours, totalAvailableHours)) / Math.max(1, totalWorkHours)) * 100));

  // Build day-by-day checklist (cap rendered schedule cleanly to min(daysLeft, 30) days while indicating full span)
  const displayDays = Math.min(daysLeft, 45);
  const days: StudyDayBlock[] = [];
  let cursor = 0;

  for (let d = 1; d <= displayDays; d++) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (d - 1));
    const dateLabel = dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', weekday: 'short' });
    let budget = safeDailyHours;
    const items: QueueItem[] = [];

    const isMockDay = (bucket !== 'emergency' && d % 7 === 0) || (bucket === 'emergency' && d === displayDays);
    if (isMockDay && budget >= 3) {
      items.push({
        id: `mock-day-${d}`,
        label: bucket === 'emergency' ? 'Final Rapid Mock & Formula Review' : `Full-Length CBT Mock Test #${Math.ceil(d / 7)}`,
        sublabel: '3-hour simulation + wrong-question log (MCQ -1/3, -2/3 check)',
        hours: 3,
        kind: 'mock',
        completed: false,
      });
      budget -= 3;
    }

    while (cursor < pendingQueue.length && budget > 0.2) {
      const next = pendingQueue[cursor];
      if (next.hours <= budget || items.length === 0) {
        items.push(next);
        budget = Math.max(0, Math.round((budget - next.hours) * 10) / 10);
        cursor++;
      } else {
        break;
      }
    }

    if (items.length === 0) {
      items.push({
        id: `rev-day-${d}`,
        label: d % 2 === 0 ? 'Spaced Revision & Short Notes Audit' : 'PYQ Timed Practice (2022–2026 Sets)',
        sublabel: 'Consolidate completed core topics and error notebook',
        hours: safeDailyHours,
        kind: 'revision',
        completed: false,
      });
    }

    const allocatedHours = Math.round(items.reduce((s, i) => s + i.hours, 0) * 10) / 10;
    const phase =
      isMockDay
        ? 'Mock & Analysis'
        : items.some((i) => i.kind === 'ga')
          ? 'Aptitude Foundation'
          : items.some((i) => i.kind === 'topic')
            ? bucket === 'emergency'
              ? 'Crunch Core'
              : 'Core Syllabus'
            : 'Revision & PYQs';

    days.push({ dayNumber: d, dateLabel, phase, allocatedHours, items });
  }

  return {
    daysLeft,
    totalAvailableHours,
    bucket,
    bucketLabel,
    bucketDescription,
    selectedTopicCount: selected.length,
    totalWorkHours,
    remainingWorkHours,
    projectedCoveragePct,
    days,
    excludedCount,
  };
}
