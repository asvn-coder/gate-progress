import type { GateMeta, PaperDataset, PaperMeta, TopicItem } from '../types';

export function buildTemplatePaperDataset(paper: PaperMeta): PaperDataset {
  const codeLower = paper.code.toLowerCase();
  const topics: TopicItem[] = [];
  let rank = 1;

  if (paper.markSplit.maths) {
    topics.push({
      id: `${codeLower}-maths-1`,
      rank: rank++,
      subject: 'Engineering Mathematics',
      title: 'Linear Algebra, Calculus & Differential Equations (Official 13 Marks Slot)',
      hits: 0,
      totalSets: 0,
      chancePct: 0,
      level: 'L1',
      recent8of8: false,
      recentLabel: 'Source Needed',
      statusTag: 'Template',
      note2027: 'Upload branch PYQ JSON to populate verified appearance counts.',
      estHours: 8,
    });
    topics.push({
      id: `${codeLower}-maths-2`,
      rank: rank++,
      subject: 'Engineering Mathematics',
      title: 'Probability, Statistics & Numerical Methods (Official Syllabus Slot)',
      hits: 0,
      totalSets: 0,
      chancePct: 0,
      level: 'L2',
      recent8of8: false,
      recentLabel: 'Source Needed',
      statusTag: 'Template',
      estHours: 6,
    });
  }

  if (paper.markSplit.partA) {
    topics.push({
      id: `${codeLower}-parta-1`,
      rank: rank++,
      subject: 'Part A (Common Compulsory)',
      title: `${paper.code} Compulsory Part A (${paper.markSplit.partA} Marks) — Drop official syllabus JSON`,
      hits: 0,
      totalSets: 0,
      chancePct: 0,
      level: 'L1',
      recent8of8: false,
      recentLabel: 'Source Needed',
      statusTag: paper.isNew2027 ? 'New in 2027' : 'Template',
      estHours: 14,
    });
  }

  if (paper.subOptions && paper.subOptions.length > 0) {
    paper.subOptions.slice(0, 4).forEach((opt, idx) => {
      topics.push({
        id: `${codeLower}-opt-${idx + 1}`,
        rank: rank++,
        subject: 'Optional / Sectional Choice',
        title: `${opt} — Template slot (upload PYQ JSON for frequency stats)`,
        hits: 0,
        totalSets: 0,
        chancePct: 0,
        level: idx < 2 ? 'L1' : 'L2',
        recent8of8: false,
        recentLabel: 'Source Needed',
        statusTag: opt.includes('Converted from TF') ? '2027 Updated' : 'Template',
        estHours: 10,
      });
    });
  } else {
    topics.push(
      {
        id: `${codeLower}-core-1`,
        rank: rank++,
        subject: `${paper.code} Core Subject`,
        title: `Core Section 1 — ${paper.name} (Template; PYQ audit needed)`,
        hits: 0,
        totalSets: 0,
        chancePct: 0,
        level: 'L1',
        recent8of8: false,
        recentLabel: 'Source Needed',
        statusTag: 'Template',
        estHours: 10,
      },
      {
        id: `${codeLower}-core-2`,
        rank: rank++,
        subject: `${paper.code} Core Subject`,
        title: `Core Section 2 — ${paper.name} (Template; PYQ audit needed)`,
        hits: 0,
        totalSets: 0,
        chancePct: 0,
        level: 'L2',
        recent8of8: false,
        recentLabel: 'Source Needed',
        statusTag: 'Template',
        estHours: 10,
      },
      {
        id: `${codeLower}-core-3`,
        rank: rank++,
        subject: `${paper.code} Core Subject`,
        title: `Core Section 3 — ${paper.name} (Template; PYQ audit needed)`,
        hits: 0,
        totalSets: 0,
        chancePct: 0,
        level: 'L3',
        recent8of8: false,
        recentLabel: 'Source Needed',
        statusTag: 'Template',
        estHours: 8,
      }
    );
  }

  return {
    code: paper.code,
    name: paper.name,
    isVerified: false,
    verification: {
      title: `${paper.code} — Template / PYQ Source Needed`,
      totalPdfs: 0,
      yearSpan: paper.archiveRange,
      totalPages: 0,
      totalSizeMb: 0,
      textPdfs: 0,
      scannedVisualAudits: [],
      uniqueQuestions: 0,
      denominatorSets: 0,
      deduplicationNote:
        'No archival PYQ PDF frequency dataset has been supplied for this branch yet. Upload a compliant branch JSON file to replace these template slots without editing UI code.',
      excludedMissingYears: [],
      gaTrackingNote: 'General Aptitude (15 marks) is shared across all 30 papers and tracked in the GA Hub.',
      recentEraSets: [],
    },
    topics,
  };
}

export function getPaperShiftDate(meta: GateMeta, paperCode: string): string {
  const slot = meta.schedule.find((s) =>
    s.sessions.some((sess) => sess === paperCode || sess.startsWith(paperCode))
  );
  return slot ? slot.date : '2027-02-06';
}

export function getPaperScheduleSlots(meta: GateMeta, paperCode: string) {
  return meta.schedule.filter((s) =>
    s.sessions.some((sess) => sess === paperCode || sess.startsWith(paperCode))
  );
}

export function computeTwoPaperDeduplication(
  primary: PaperMeta,
  secondary: PaperMeta | null
): { sharedSections: string[]; notes: string[] } {
  if (!secondary || secondary.code === primary.code) {
    return { sharedSections: [], notes: [] };
  }
  const sharedSections: string[] = ['General Aptitude (15 marks — tracked once)'];
  const notes: string[] = [
    `General Aptitude (10 questions / 15 marks) is identical for ${primary.code} and ${secondary.code} and is automatically deduplicated in your tracker.`,
  ];

  const primaryHasMaths = Boolean(primary.markSplit.maths || ['DA', 'MA', 'ST', 'XE'].includes(primary.code));
  const secondaryHasMaths = Boolean(secondary.markSplit.maths || ['DA', 'MA', 'ST', 'XE'].includes(secondary.code));

  if (primaryHasMaths && secondaryHasMaths) {
    sharedSections.push('Linear Algebra, Calculus & Probability overlap');
    notes.push(
      `Both ${primary.code} and ${secondary.code} include Engineering/Applied Mathematics foundations — study Linear Algebra, Calculus, and Probability once and revise for both.`
    );
  }

  return { sharedSections, notes };
}
