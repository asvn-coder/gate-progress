import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Printer,
  Search,
  Sparkles,
  Square,
  StickyNote,
  Users,
} from 'lucide-react';
import type { GateMeta, OfficialSyllabusData, PaperMeta } from '../types';
import { buildYouTubeSearchUrl } from '../utils/youtube';

interface OfficialSyllabusPanelProps {
  meta: GateMeta;
  primaryPaper: PaperMeta;
  syllabusData: OfficialSyllabusData | null;
  completedSyllabusIds: Record<string, boolean>;
  syllabusNotes: Record<string, string>;
  onToggleSyllabusItem: (id: string) => void;
  onSaveSyllabusNote: (id: string, note: string) => void;
}

type SyllabusFilter = 'all' | 'incomplete' | 'completed' | 'changed2027';

export function OfficialSyllabusPanel({
  meta,
  primaryPaper,
  syllabusData,
  completedSyllabusIds,
  syllabusNotes,
  onToggleSyllabusItem,
  onSaveSyllabusNote,
}: OfficialSyllabusPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<SyllabusFilter>('all');
  const [sortBy, setSortBy] = useState<'order' | 'marks'>('order');
  const [showWeightageChart, setShowWeightageChart] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'sec-1': true,
    'sec-2': true,
    'sec-3': true,
    'sec-10': true,
  });
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);

  const isCsLoaded = primaryPaper.code === 'CS' && Boolean(syllabusData);

  const overallStats = useMemo(() => {
    if (!syllabusData || !isCsLoaded) return { total: 0, done: 0, pct: 0, changedSections: 0, totalTeachers: 0 };
    const allItems = syllabusData.sections.flatMap((s) => s.units.flatMap((u) => u.items));
    const done = allItems.filter((i) => completedSyllabusIds[i.id]).length;
    const changedSections = syllabusData.sections.filter((s) => s.status2027 !== 'unchanged').length;
    const totalTeachers = syllabusData.sections.reduce((acc, s) => acc + (s.teachers?.length ?? 0), 0);
    return {
      total: allItems.length,
      done,
      pct: allItems.length > 0 ? Math.round((done / allItems.length) * 100) : 0,
      changedSections,
      totalTeachers,
    };
  }, [syllabusData, isCsLoaded, completedSyllabusIds]);

  const filteredSections = useMemo(() => {
    if (!syllabusData || !isCsLoaded) return [];
    const q = searchQuery.trim().toLowerCase();

    return syllabusData.sections
      .filter((sec) => (filter === 'changed2027' ? sec.status2027 !== 'unchanged' : true))
      .map((sec) => {
        const units = sec.units
          .map((unit) => {
            const items = unit.items.filter((item) => {
              const done = Boolean(completedSyllabusIds[item.id]);
              if (filter === 'incomplete' && done) return false;
              if (filter === 'completed' && !done) return false;
              if (filter === 'changed2027' && !item.tag && sec.status2027 === 'unchanged') return false;
              const matchesTeacher = Boolean(
                q &&
                  sec.teachers?.some(
                    (t) =>
                      t.name.toLowerCase().includes(q) ||
                      t.channel.toLowerCase().includes(q) ||
                      t.focus.toLowerCase().includes(q)
                  )
              );
              if (
                q &&
                !matchesTeacher &&
                !item.text.toLowerCase().includes(q) &&
                !unit.name.toLowerCase().includes(q) &&
                !sec.title.toLowerCase().includes(q)
              ) {
                return false;
              }
              return true;
            });
            return { ...unit, items };
          })
          .filter((unit) => unit.items.length > 0);
        return { ...sec, units };
      })
      .filter((sec) => sec.units.length > 0)
      .sort((a, b) =>
        sortBy === 'marks'
          ? (b.weightageMarks ?? 0) - (a.weightageMarks ?? 0) || a.number - b.number
          : a.number - b.number
      );
  }, [syllabusData, isCsLoaded, searchQuery, filter, sortBy, completedSyllabusIds]);

  const weightageRows = useMemo(() => {
    if (!syllabusData || !isCsLoaded) return [];
    const tech = syllabusData.sections.map((s) => ({
      id: s.id,
      label: `Sec ${s.number}: ${s.title}`,
      shortLabel: s.title,
      marks: s.weightageMarks ?? 0,
      range: s.weightageRange ?? '',
      isGa: false,
      revised: s.status2027 !== 'unchanged',
    }));
    return [
      {
        id: 'ga-fixed',
        label: 'General Aptitude (Common · Fixed)',
        shortLabel: 'General Aptitude',
        marks: 15,
        range: 'Fixed official',
        isGa: true,
        revised: false,
      },
      ...tech.sort((a, b) => b.marks - a.marks),
    ];
  }, [syllabusData, isCsLoaded]);

  const jumpToSection = (id: string) => {
    if (id === 'ga-fixed') return;
    setFilter('all');
    setSearchQuery('');
    setExpandedIds((prev) => ({ ...prev, [id]: true }));
    window.setTimeout(() => {
      document.getElementById(`syllabus-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const toggleSection = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllExpanded = (open: boolean) => {
    if (!syllabusData) return;
    const next: Record<string, boolean> = {};
    for (const s of syllabusData.sections) next[s.id] = open;
    setExpandedIds(next);
  };

  // Non-CS honest official structure view
  if (!isCsLoaded || !syllabusData) {
    return (
      <div className="space-y-5">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {meta.organizingInstitute} · {primaryPaper.category}
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {primaryPaper.code} — {primaryPaper.name} Official Structure
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {primaryPaper.markSplit.label}
              </p>
            </div>
            <a
              href={meta.officialWebsite}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              Official Syllabus PDF
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">Marks Distribution</h3>
              <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                <li>• General Aptitude (Common): <strong className="font-mono text-slate-900 dark:text-slate-200">{primaryPaper.markSplit.ga} Marks</strong> (10 questions)</li>
                {primaryPaper.markSplit.maths && (
                  <li>• Engineering Mathematics: <strong className="font-mono text-slate-900 dark:text-slate-200">{primaryPaper.markSplit.maths} Marks</strong></li>
                )}
                {primaryPaper.markSplit.core && (
                  <li>• Core Subject Syllabus: <strong className="font-mono text-slate-900 dark:text-slate-200">{primaryPaper.markSplit.core} Marks</strong></li>
                )}
                {primaryPaper.markSplit.partA && (
                  <li>• Part A (Compulsory): <strong className="font-mono text-slate-900 dark:text-slate-200">{primaryPaper.markSplit.partA} Marks</strong></li>
                )}
                {primaryPaper.markSplit.partB && (
                  <li>• Part B (Sectional Choice): <strong className="font-mono text-slate-900 dark:text-slate-200">{primaryPaper.markSplit.partB} Marks</strong></li>
                )}
              </ul>
            </div>

            {primaryPaper.subOptions && primaryPaper.subOptions.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">Official Sectional / Optional Choices</h3>
                <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                  {primaryPaper.subOptions.map((opt) => (
                    <li key={opt}>• {opt}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <p className="text-xs text-amber-800 dark:text-amber-300 pt-3 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
            Detailed line-by-line syllabus checklist is currently pre-loaded for <strong>CS (Computer Science &amp; IT)</strong>. For {primaryPaper.code}, refer to the official IIT Madras syllabus PDF linked above — zero unverified micro-topics are fabricated here.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Summary Header Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 print-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="whitespace-nowrap">{syllabusData.organizingInstitute}</span>
              <span className="whitespace-nowrap"><span aria-hidden="true">· </span>{syllabusData.exam} Official CS Syllabus</span>
              <span className="whitespace-nowrap"><span aria-hidden="true">· </span>{syllabusData.sections.length} Technical Sections</span>
              <span className="whitespace-nowrap"><span aria-hidden="true">· </span>{overallStats.changedSections} Rewritten/Trimmed in 2027</span>
              <span className="whitespace-nowrap"><span aria-hidden="true">· </span>{overallStats.totalTeachers} Teacher Picks (5+ / subject)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              {syllabusData.note}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print Syllabus
            </button>
            <a
              href={syllabusData.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-[#0F4C81] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              IIT Madras PDF
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Overall Syllabus Progress Bar */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Syllabus Completion
            </span>
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
              {overallStats.done}/{overallStats.total} micro-topics · {overallStats.pct}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 progress-bar-fill"
              style={{ transform: `scaleX(${overallStats.pct / 100})` }}
            />
          </div>
        </div>
      </section>

      {/* Subject-Wise Marks Weightage Overview (100 Marks) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden print-card">
        <button
          type="button"
          onClick={() => setShowWeightageChart((prev) => !prev)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          aria-expanded={showWeightageChart}
        >
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              Subject-Wise Marks Weightage (2021–2026 Avg · 100 Marks)
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0 text-xs text-slate-500 dark:text-slate-400">
            <span className="hidden sm:inline">GA 15 fixed + Technical ~85</span>
            {showWeightageChart ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </button>

        {showWeightageChart && (
          <div className="px-5 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
              {weightageRows.map((row) => {
                const widthPct = Math.min(100, (row.marks / 15) * 100);
                const inner = (
                  <>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {row.label}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap shrink-0">
                        {row.isGa ? '15 marks' : `~${row.marks} marks`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.isGa
                              ? 'bg-emerald-600 dark:bg-emerald-400'
                              : row.revised
                                ? 'bg-violet-600 dark:bg-violet-400'
                                : 'bg-[#0F4C81] dark:bg-blue-400'
                          }`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 whitespace-nowrap w-20 text-right tabular-nums">
                        {row.range}
                      </span>
                    </div>
                  </>
                );
                return row.isGa ? (
                  <div key={row.id} className="space-y-1 py-0.5">
                    {inner}
                  </div>
                ) : (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => jumpToSection(row.id)}
                    className="space-y-1 py-0.5 text-left hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    {inner}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              Note: IIT Madras officially fixes only General Aptitude (15 marks) and Engineering Maths (~13%). Core subject marks vary slightly per shift — averages above reflect 2021–2026 papers. Click any subject row to jump straight to its syllabus &amp; teachers.
            </p>
          </div>
        )}
      </section>

      {/* Search, Filter & Expand/Collapse Controls */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between no-print">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topic or teacher (e.g. K-map, Socket API, Vishvadeep, Abdul Bari)..."
            aria-label="Search official CS syllabus"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'all', label: 'All (10)' },
              { key: 'incomplete', label: 'Incomplete' },
              { key: 'completed', label: 'Done' },
              { key: 'changed2027', label: '2027 Rewritten' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilter(chip.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === chip.key
                  ? 'bg-[#0F4C81] text-white dark:bg-blue-600'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {chip.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSortBy((prev) => (prev === 'order' ? 'marks' : 'order'))}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              sortBy === 'marks'
                ? 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {sortBy === 'marks' ? 'Sorted: By Marks ↓' : 'Sort: By Marks'}
          </button>
          <button
            type="button"
            onClick={() => setAllExpanded(true)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setAllExpanded(false)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Collapse
          </button>
        </div>
      </div>

      {/* All 10 Official CS Sections */}
      {filteredSections.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No syllabus topics match your current search/filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSections.map((sec) => {
            const origSec = syllabusData.sections.find((s) => s.id === sec.id) ?? sec;
            const origItems = origSec.units.flatMap((u) => u.items);
            const secDone = origItems.filter((i) => completedSyllabusIds[i.id]).length;
            const secPct = origItems.length > 0 ? Math.round((secDone / origItems.length) * 100) : 0;
            const isOpen = Boolean(searchQuery.trim()) || Boolean(expandedIds[sec.id]);
            const isChanged = sec.status2027 !== 'unchanged';

            return (
              <section
                key={sec.id}
                id={`syllabus-${sec.id}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden print-card scroll-mt-16"
              >
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#0F4C81] dark:text-blue-400 tabular-nums">
                        Section {sec.number}
                      </span>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {sec.title}
                      </h3>
                      {typeof sec.weightageMarks === 'number' && (
                        <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0F4C81] dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300 whitespace-nowrap shrink-0 tabular-nums">
                          ~{sec.weightageMarks} marks
                        </span>
                      )}
                      {isChanged && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-800 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300 whitespace-nowrap shrink-0">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {sec.status2027 === 'trimmed' ? '2027 Trimmed' : '2027 Rewritten'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sec.markNote}
                      {sec.weightageRange && (
                        <span className="whitespace-nowrap">
                          <span aria-hidden="true"> · </span>
                          Range {sec.weightageRange}
                        </span>
                      )}
                      {origSec.teachers && origSec.teachers.length > 0 && (
                        <span className="whitespace-nowrap">
                          <span aria-hidden="true"> · </span>
                          {origSec.teachers.length} teachers
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-24 sm:w-28 space-y-1">
                      <div className="text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {secDone}/{origItems.length} · {secPct}%
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 progress-bar-fill"
                          style={{ transform: `scaleX(${secPct / 100})` }}
                        />
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-4 space-y-5">
                    {sec.changeSummary && (
                      <div className="rounded-lg bg-violet-50/70 dark:bg-violet-950/25 border border-violet-200/80 dark:border-violet-900/50 px-3.5 py-2.5 text-xs text-violet-950 dark:text-violet-200 leading-relaxed">
                        <strong>2027 Update Note:</strong> {sec.changeSummary}
                      </div>
                    )}

                    {sec.removedItems && sec.removedItems.length > 0 && (
                      <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="space-y-1">
                          {sec.removedItems.map((msg, i) => (
                            <p key={i} className="leading-relaxed">{msg}</p>
                          ))}
                        </div>
                      </div>
                    )}

                    {origSec.teachers && origSec.teachers.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            <Users className="h-3.5 w-3.5 text-[#0F4C81] dark:text-blue-400" aria-hidden="true" />
                            Recommended Teachers ({origSec.teachers.length})
                          </h4>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 hidden sm:inline">
                            Click any teacher for YouTube playlist search
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {origSec.teachers.map((teacher) => (
                            <a
                              key={`${sec.id}-${teacher.name}`}
                              href={buildYouTubeSearchUrl(sec.title, teacher.name)}
                              target="_blank"
                              rel="noreferrer"
                              className="group rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2.5 hover:border-[#0F4C81]/40 dark:hover:border-blue-500/40 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {teacher.name}
                                </p>
                                <p className="text-[11px] text-[#0F4C81] dark:text-blue-400 font-medium truncate">
                                  {teacher.channel}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                                  {teacher.focus}
                                </p>
                              </div>
                              <ExternalLink
                                className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#0F4C81] dark:group-hover:text-blue-400 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-4">
                      {sec.units.map((unit) => (
                        <div key={unit.id} className="space-y-1.5">
                          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {unit.name}
                          </h4>
                          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200/80 dark:border-slate-800 rounded-lg overflow-hidden">
                            {unit.items.map((item) => {
                              const done = Boolean(completedSyllabusIds[item.id]);
                              const noteText = syllabusNotes[item.id] ?? '';
                              const noteOpen = openNoteId === item.id;
                              return (
                                <li
                                  key={item.id}
                                  className={`px-3.5 py-2.5 transition-colors ${
                                    done
                                      ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                                  }`}
                                >
                                  <div className="flex items-start gap-3">
                                    <button
                                      type="button"
                                      onClick={() => onToggleSyllabusItem(item.id)}
                                      className="mt-0.5 shrink-0 text-slate-400 hover:text-[#0F4C81] dark:hover:text-blue-400 cursor-pointer"
                                      aria-label={done ? `Mark ${item.text} incomplete` : `Mark ${item.text} complete`}
                                      aria-pressed={done}
                                    >
                                      {done ? (
                                        <CheckSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                      ) : (
                                        <Square className="h-4 w-4" />
                                      )}
                                    </button>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                                          <span
                                            className={`text-sm leading-snug ${
                                              done
                                                ? 'line-through text-slate-400 dark:text-slate-500'
                                                : 'text-slate-800 dark:text-slate-200'
                                            }`}
                                          >
                                            {item.text}
                                          </span>
                                          {item.tag && (
                                            <span className="inline-flex items-center rounded-md border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-800 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300 whitespace-nowrap shrink-0">
                                              {item.tag}
                                            </span>
                                          )}
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() => setOpenNoteId(noteOpen ? null : item.id)}
                                          className={`p-1 rounded transition-colors cursor-pointer shrink-0 no-print ${
                                            noteText || noteOpen
                                              ? 'text-[#0F4C81] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
                                              : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                          }`}
                                          aria-label={`Notes for ${item.text}`}
                                          aria-expanded={noteOpen}
                                        >
                                          <StickyNote className="h-3.5 w-3.5" />
                                        </button>
                                      </div>

                                      {noteOpen && (
                                        <div className="pt-2 no-print">
                                          <textarea
                                            rows={2}
                                            value={noteText}
                                            onChange={(e) => onSaveSyllabusNote(item.id, e.target.value)}
                                            placeholder="Add lecture link, formula reminder, or weak spot..."
                                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30"
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
