import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Info,
  Plus,
  Search,
  Youtube,
} from 'lucide-react';
import type {
  BTechDataset,
  BTechPersistedState,
  BTechSubjectCategory,
  BTechYearNumber,
} from '../../btechTypes';
import { buildBTechYouTubeUrl, computeBTechSubjectProgress, getSubjectsForYear } from '../../utils/btech';

interface BTechSubjectsViewProps {
  dataset: BTechDataset;
  state: BTechPersistedState;
  initialFocusSubjectId?: string;
  onSelectYear: (year: BTechYearNumber) => void;
  onToggleSubject: (subjectId: string) => void;
  onToggleTopic: (topicId: string) => void;
  onToggleExamSaver: (saverId: string) => void;
  onSaveNote: (subjectId: string, note: string) => void;
}

type CategoryFilter = 'all' | BTechSubjectCategory;
type ContentViewMode = 'both' | 'saver' | 'syllabus';

const CATEGORY_LABEL: Record<BTechSubjectCategory, string> = {
  core: 'Core',
  elective: 'Elective',
  'non-credit': 'Non-Credit',
};

export function BTechSubjectsView({
  dataset,
  state,
  initialFocusSubjectId,
  onSelectYear,
  onToggleSubject,
  onToggleTopic,
  onToggleExamSaver,
  onSaveNote,
}: BTechSubjectsViewProps) {
  const initialSubject = initialFocusSubjectId
    ? dataset.subjects.find((s) => s.id === initialFocusSubjectId)
    : null;

  const [filterMode, setFilterMode] = useState<'year' | 'selected'>('year');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [contentMode, setContentMode] = useState<ContentViewMode>('both');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(initialSubject?.id ?? null);
  // Store manually collapsed units so ALL 5 units default to OPEN immediately!
  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({});

  const activeYear = state.selectedYear;
  const yearMeta = dataset.years.find((y) => y.year === activeYear) ?? dataset.years[0];
  const selectedSet = useMemo(() => new Set(state.selectedSubjectIds), [state.selectedSubjectIds]);

  const scopedSubjects = useMemo(() => {
    return filterMode === 'selected'
      ? dataset.subjects.filter((s) => selectedSet.has(s.id))
      : getSubjectsForYear(dataset, activeYear);
  }, [dataset, filterMode, activeYear, selectedSet]);

  const categoryCounts = useMemo(
    () => ({
      all: scopedSubjects.length,
      core: scopedSubjects.filter((s) => (s.category ?? 'core') === 'core').length,
      elective: scopedSubjects.filter((s) => s.category === 'elective').length,
      'non-credit': scopedSubjects.filter((s) => s.category === 'non-credit').length,
    }),
    [scopedSubjects]
  );

  const effectiveCategory: CategoryFilter =
    categoryFilter !== 'all' && categoryCounts[categoryFilter] === 0 ? 'all' : categoryFilter;

  const visibleSubjects = useMemo(() => {
    const byCategory =
      effectiveCategory === 'all'
        ? scopedSubjects
        : scopedSubjects.filter((s) => (s.category ?? 'core') === effectiveCategory);
    const q = query.trim().toLowerCase();
    if (!q) return byCategory;
    return byCategory.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.electiveGroup ?? '').toLowerCase().includes(q) ||
        (s.category ?? 'core').toLowerCase().includes(q) ||
        s.examSaver.some((e) => e.text.toLowerCase().includes(q)) ||
        s.units.some((u) => u.title.toLowerCase().includes(q) || u.topics.some((t) => t.text.toLowerCase().includes(q)))
    );
  }, [scopedSubjects, effectiveCategory, query]);

  const filterOptions: { id: CategoryFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: categoryCounts.all },
    ...(categoryCounts.core > 0
      ? [{ id: 'core' as const, label: 'Core', count: categoryCounts.core }]
      : []),
    ...(categoryCounts.elective > 0
      ? [{ id: 'elective' as const, label: 'Elective', count: categoryCounts.elective }]
      : []),
    ...(categoryCounts['non-credit'] > 0
      ? [{ id: 'non-credit' as const, label: 'Non-Credit', count: categoryCounts['non-credit'] }]
      : []),
  ];

  const toggleAllUnitsForSubject = (subjectId: string, unitNumbers: number[], shouldCollapse: boolean) => {
    setCollapsedUnits((prev) => {
      const next = { ...prev };
      for (const n of unitNumbers) {
        next[`${subjectId}-u${n}`] = shouldCollapse;
      }
      return next;
    });
  };

  return (
    <div className="space-y-5">
      {/* Header & Year Selector */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              B.Tech CSE Subjects &amp; Syllabus
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Core, Elective aur Non-Credit subjects — har subject open karne par Last-Minute Exam Saver aur poora 5-Unit Syllabus dono ek sath dikhenge.
            </p>
          </div>
          <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-1 shrink-0 self-start">
            <button
              type="button"
              onClick={() => setFilterMode('year')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'year'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              By Year
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('selected')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                filterMode === 'selected'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              My Selected ({state.selectedSubjectIds.length})
            </button>
          </div>
        </div>

        {/* Year Tabs */}
        {filterMode === 'year' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {dataset.years.map((y) => {
              const active = activeYear === y.year;
              const ySubs = getSubjectsForYear(dataset, y.year);
              const hasExtras = ySubs.some((s) => (s.category ?? 'core') !== 'core');
              return (
                <button
                  key={y.year}
                  type="button"
                  onClick={() => {
                    onSelectYear(y.year);
                    setExpandedId(null);
                  }}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0F4C81] bg-blue-50 text-[#0F4C81] dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="block text-sm font-bold">{y.title}</span>
                  <span className="block text-[11px] opacity-80 truncate tabular-nums">
                    {ySubs.length} subjects{hasExtras ? ' · + electives' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Category Filter Tabs + Search */}
        <div className="space-y-3">
          {filterOptions.length > 2 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by subject type">
              {filterOptions.map((opt) => {
                const active = effectiveCategory === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategoryFilter(opt.id)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0F4C81] bg-[#0F4C81] text-white dark:border-blue-500 dark:bg-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label} ({opt.count})
                  </button>
                );
              })}
            </div>
          )}

          <label className="relative block">
            <span className="sr-only">Search B.Tech subject, code or topic</span>
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subject, code (e.g. BCS301, BCS055, BNC501), or Exam Saver topic..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </label>
        </div>

        {filterMode === 'year' && (
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {yearMeta.note}
          </p>
        )}
      </section>

      {/* Empty Selected Filter */}
      {visibleSubjects.length === 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {filterMode === 'selected' && state.selectedSubjectIds.length === 0
              ? 'Abhi koi subject add nahi hua hai.'
              : 'Koi subject match nahi hua.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filterMode === 'selected' && state.selectedSubjectIds.length === 0
              ? '"By Year" tab par click karke apna current year choose karo aur "+ Add" dabao.'
              : 'Doosra keyword try karo ya category/search clear karo.'}
          </p>
        </section>
      )}

      {/* Subject List */}
      <div className="space-y-3">
        {visibleSubjects.map((sub) => {
          const isAdded = selectedSet.has(sub.id);
          const isExpanded = expandedId === sub.id;
          const category = sub.category ?? 'core';
          const prog = computeBTechSubjectProgress(sub, state.completedTopicIds, state.completedExamSaverIds);
          const unitNumbers = sub.units.map((u) => u.number);
          const anyUnitOpen = unitNumbers.some((n) => !collapsedUnits[`${sub.id}-u${n}`]);

          return (
            <article
              key={sub.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
            >
              {/* Subject Row Header */}
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                  aria-expanded={isExpanded}
                  className="flex-1 min-w-0 text-left flex items-start gap-3 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {sub.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {sub.code} · {sub.credits} Credits · Typical {sub.typicalSem}
                      {sub.electiveGroup
                        ? ` · ${sub.electiveGroup}`
                        : category !== 'core'
                          ? ` · ${CATEGORY_LABEL[category]}`
                          : ''}
                      {` · ${sub.examSaver.length} Exam Saver`}
                    </p>
                    {isAdded && (
                      <div className="pt-1 max-w-sm space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0F4C81] dark:bg-blue-400 progress-bar-fill"
                            style={{ transform: `scaleX(${prog.overallPct / 100})` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          Progress: {prog.overallPct}% · Saver {prog.saverDone}/{prog.saverTotal} · Units {prog.unitDone}/{prog.unitTotal}
                        </p>
                      </div>
                    )}
                  </div>
                  <span className="mt-1 text-slate-400 shrink-0" aria-hidden="true">
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSubject(sub.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isAdded
                      ? 'bg-teal-600 text-white hover:bg-teal-700'
                      : 'border border-[#0F4C81] dark:border-blue-500 text-[#0F4C81] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40'
                  }`}
                >
                  {isAdded ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{isAdded ? 'Added in My Sem' : 'Add Subject'}</span>
                </button>
              </div>

              {/* Expanded Details: View Switcher + Exam Saver + All 5 Units Open + 5 Channels + Notes */}
              {isExpanded && (
                <div className="border-t border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-6 bg-slate-50/40 dark:bg-slate-950/30">
                  {/* View Mode Switcher: Both | Exam Saver Only | Full 5-Unit Syllabus */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                    <div
                      className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1"
                      role="group"
                      aria-label="Choose what to show inside this subject"
                    >
                      {(
                        [
                          { id: 'both', label: 'Both (Full + Exam Saver)' },
                          { id: 'saver', label: 'End-Time / Exam Saver Only' },
                          { id: 'syllabus', label: 'Full 5-Unit Syllabus' },
                        ] as { id: ContentViewMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setContentMode(opt.id)}
                          aria-pressed={contentMode === opt.id}
                          className={`rounded-md px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                            contentMode === opt.id
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 1. Last-Minute Exam Saver (Must-Do / Prudent Topics) */}
                  {(contentMode === 'both' || contentMode === 'saver') && (
                    <section className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                          <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                          <span>Last-Minute Exam Saver (Must-Do / Prudent Topics)</span>
                        </h3>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {prog.saverDone}/{prog.saverTotal} done
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Exam paas ho to sabse pehle yeh topics aur clean diagrams prepare karo.
                      </p>
                      <ul className="divide-y divide-amber-200/60 dark:divide-amber-900/40 rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20">
                        {sub.examSaver.map((item) => {
                          const done = Boolean(state.completedExamSaverIds[item.id]);
                          const ytUrl = buildBTechYouTubeUrl(sub.name, sub.teachers[0]?.channel ?? 'AKTU', item.text);
                          return (
                            <li key={item.id} className="px-3 py-2.5 flex items-start justify-between gap-3">
                              <label className="flex items-start gap-2.5 flex-1 min-w-0 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={done}
                                  onChange={() => onToggleExamSaver(item.id)}
                                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 accent-amber-600 shrink-0"
                                />
                                <span
                                  className={`text-xs sm:text-sm leading-snug ${
                                    done
                                      ? 'line-through text-slate-400 dark:text-slate-500'
                                      : 'text-slate-800 dark:text-slate-200 font-medium'
                                  }`}
                                >
                                  {item.text}
                                  {item.guaranteed && (
                                    <span className="ml-2 font-mono text-[11px] font-semibold text-red-700 dark:text-red-400">
                                      · High Repeat
                                    </span>
                                  )}
                                </span>
                              </label>
                              <a
                                href={ytUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 mt-0.5"
                                aria-label={`Search ${item.text} on YouTube`}
                              >
                                YouTube
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  )}

                  {/* 2. Full Official 5-Unit Syllabus (ALL 5 UNITS OPEN BY DEFAULT) */}
                  {(contentMode === 'both' || contentMode === 'syllabus') && (
                    <section className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                          <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
                          <span>Full Official 5-Unit Syllabus</span>
                        </h3>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => toggleAllUnitsForSubject(sub.id, unitNumbers, anyUnitOpen)}
                            className="text-[11px] font-semibold text-[#0F4C81] dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {anyUnitOpen ? 'Collapse All Units' : 'Expand All Units'}
                          </button>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {prog.unitDone}/{prog.unitTotal} done
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {sub.units.map((unit) => {
                          const unitKey = `${sub.id}-u${unit.number}`;
                          const unitOpen = !collapsedUnits[unitKey];
                          const uDone = unit.topics.filter((t) => state.completedTopicIds[t.id]).length;
                          return (
                            <div
                              key={unitKey}
                              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setCollapsedUnits((prev) => ({ ...prev, [unitKey]: unitOpen }))
                                }
                                aria-expanded={unitOpen}
                                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                              >
                                <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                                  Unit {unit.number}: {unit.title}
                                </span>
                                <span className="inline-flex items-center gap-2 shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                  {uDone}/{unit.topics.length}
                                  {unitOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                                </span>
                              </button>
                              {unitOpen && (
                                <ul className="border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                                  {unit.topics.map((topic) => {
                                    const done = Boolean(state.completedTopicIds[topic.id]);
                                    const ytUrl = buildBTechYouTubeUrl(
                                      sub.name,
                                      sub.teachers[0]?.channel ?? 'AKTU',
                                      topic.text
                                    );
                                    return (
                                      <li key={topic.id} className="px-3.5 py-2 flex items-start justify-between gap-3">
                                        <label className="flex items-start gap-2.5 flex-1 min-w-0 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={done}
                                            onChange={() => onToggleTopic(topic.id)}
                                            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 shrink-0"
                                          />
                                          <span
                                            className={`text-xs leading-relaxed ${
                                              done
                                                ? 'line-through text-slate-400 dark:text-slate-500'
                                                : 'text-slate-700 dark:text-slate-300'
                                            }`}
                                          >
                                            {topic.text}
                                          </span>
                                        </label>
                                        <a
                                          href={ytUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-[11px] text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 mt-0.5"
                                          aria-label={`Search ${topic.text} on YouTube`}
                                        >
                                          Watch
                                        </a>
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* 3. Best 5 YouTube Channels (Zero Skip) */}
                  <section className="space-y-2.5">
                    <h3 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                      <Youtube className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                      <span>Best YouTube Channels — Start from Scratch ({sub.teachers.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {sub.teachers.map((t) => (
                        <a
                          key={t.channel}
                          href={buildBTechYouTubeUrl(sub.name, t.channel)}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 hover:border-[#0F4C81] dark:hover:border-blue-500 transition-colors flex flex-col justify-between gap-2"
                        >
                          <div className="space-y-0.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {t.channel}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                              {t.focus}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F4C81] dark:text-blue-400">
                            Open Playlist Search
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </span>
                        </a>
                      ))}
                    </div>
                  </section>

                  {/* PYQ Status Note + Personal Notes */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      <Info className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" aria-hidden="true" />
                      <span>{sub.pyqStatus}</span>
                    </div>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Personal Notes ({sub.code})
                      </span>
                      <textarea
                        rows={2}
                        value={state.subjectNotes[sub.id] ?? ''}
                        onChange={(e) => onSaveNote(sub.id, e.target.value)}
                        placeholder="Important formulas, repeated PYQ years, teacher playlist link..."
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                      />
                    </label>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Year Mandatory Labs / Electives / Projects Info */}
      {filterMode === 'year' && yearMeta.extras.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {yearMeta.title} — Electives, Audit &amp; Projects
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {yearMeta.extras.map((group) => (
              <div key={group.label} className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {group.label}
                </h3>
                <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed list-disc pl-4">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
