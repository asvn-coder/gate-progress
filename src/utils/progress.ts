import type { GACommonData, OfficialSyllabusData, PaperDataset, TopicItem } from '../types';

export interface SyllabusSectionProgress {
  number: number;
  title: string;
  weightageMarks: number;
  total: number;
  done: number;
  pct: number;
}

export interface SyllabusProgressStats {
  total: number;
  done: number;
  pct: number;
  sections: SyllabusSectionProgress[];
}

export interface ProgressStats {
  activeTotal: number;
  activeDone: number;
  retiredCount: number;
  overallTopicsPct: number;
  gaTotal: number;
  gaDone: number;
  gaPct: number;
  mustDoTotal: number;
  mustDoDone: number;
  mustDoPct: number;
  overallReadinessPct: number;
  highChanceCoveredPct: number;
  bySubject: {
    subject: string;
    total: number;
    done: number;
    pct: number;
    avgChance: number;
    mustDoTotal: number;
    mustDoDone: number;
  }[];
  levelCounts: { level: string; total: number; done: number }[];
}

export function computeProgressStats(
  dataset: PaperDataset,
  gaData: GACommonData,
  completedTopicIds: Record<string, boolean>,
  completedGaIds: Record<string, boolean>
): ProgressStats {
  const activeTopics = dataset.topics.filter((t) => !t.retired);
  const retiredCount = dataset.topics.length - activeTopics.length;
  const activeDone = activeTopics.filter((t) => completedTopicIds[t.id]).length;
  const overallTopicsPct = activeTopics.length > 0 ? Math.round((activeDone / activeTopics.length) * 100) : 0;

  const gaItems = gaData.sections.flatMap((s) => s.items);
  const gaTotal = gaItems.length;
  const gaDone = gaItems.filter((i) => completedGaIds[i.id]).length;
  const gaPct = gaTotal > 0 ? Math.round((gaDone / gaTotal) * 100) : 0;

  const mustDoTopics = activeTopics.filter((t) => t.level === 'L1' || t.recent8of8);
  const mustDoDone = mustDoTopics.filter((t) => completedTopicIds[t.id]).length;
  const mustDoPct = mustDoTopics.length > 0 ? Math.round((mustDoDone / mustDoTopics.length) * 100) : 0;

  // Weighted readiness mirrors official exam split: GA 15% + Subject 85%
  const overallReadinessPct = Math.round(gaPct * 0.15 + overallTopicsPct * 0.85);

  const chanceSumTotal = activeTopics.reduce((acc, t) => acc + (t.chancePct || 0), 0);
  const chanceSumDone = activeTopics
    .filter((t) => completedTopicIds[t.id])
    .reduce((acc, t) => acc + (t.chancePct || 0), 0);
  const highChanceCoveredPct = chanceSumTotal > 0 ? Math.round((chanceSumDone / chanceSumTotal) * 100) : overallTopicsPct;

  const subjectMap = new Map<string, TopicItem[]>();
  for (const t of activeTopics) {
    const list = subjectMap.get(t.subject) ?? [];
    list.push(t);
    subjectMap.set(t.subject, list);
  }

  const bySubject = Array.from(subjectMap.entries())
    .map(([subject, list]) => {
      const done = list.filter((t) => completedTopicIds[t.id]).length;
      const mustDo = list.filter((t) => t.level === 'L1' || t.recent8of8);
      const mustDone = mustDo.filter((t) => completedTopicIds[t.id]).length;
      const avgChance = list.length > 0 ? Math.round(list.reduce((s, t) => s + t.chancePct, 0) / list.length) : 0;
      return {
        subject,
        total: list.length,
        done,
        pct: list.length > 0 ? Math.round((done / list.length) * 100) : 0,
        avgChance,
        mustDoTotal: mustDo.length,
        mustDoDone: mustDone,
      };
    })
    .sort((a, b) => b.avgChance - a.avgChance || b.total - a.total);

  const levels = ['L1', 'L2', 'L3', 'L4', 'L5'] as const;
  const levelCounts = levels.map((level) => {
    const list = dataset.topics.filter((t) => t.level === level);
    const done = list.filter((t) => completedTopicIds[t.id]).length;
    return { level, total: list.length, done };
  });

  return {
    activeTotal: activeTopics.length,
    activeDone,
    retiredCount,
    overallTopicsPct,
    gaTotal,
    gaDone,
    gaPct,
    mustDoTotal: mustDoTopics.length,
    mustDoDone,
    mustDoPct,
    overallReadinessPct,
    highChanceCoveredPct,
    bySubject,
    levelCounts,
  };
}

export function computeSyllabusProgress(
  syllabusData: OfficialSyllabusData | null,
  completedSyllabusIds: Record<string, boolean>
): SyllabusProgressStats | null {
  if (!syllabusData) return null;
  let total = 0;
  let done = 0;
  const sections: SyllabusSectionProgress[] = syllabusData.sections.map((sec) => {
    const items = sec.units.flatMap((u) => u.items);
    const secTotal = items.length;
    const secDone = items.filter((i) => completedSyllabusIds[i.id]).length;
    total += secTotal;
    done += secDone;
    return {
      number: sec.number,
      title: sec.title,
      weightageMarks: sec.weightageMarks ?? 0,
      total: secTotal,
      done: secDone,
      pct: secTotal > 0 ? Math.round((secDone / secTotal) * 100) : 0,
    };
  });
  return {
    total,
    done,
    pct: total > 0 ? Math.round((done / total) * 100) : 0,
    sections,
  };
}
