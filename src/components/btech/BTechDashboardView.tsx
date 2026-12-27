import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  GraduationCap,
  Plus,
} from 'lucide-react';
import type {
  BTechDataset,
  BTechNavTab,
  BTechPersistedState,
  BTechSubjectCategory,
  BTechYearNumber,
} from '../../btechTypes';
import {
  classifyBTechUrgency,
  computeBTechDaysLeft,
  computeBTechOverallProgress,
  getSubjectsForYear,
} from '../../utils/btech';
import { ProgressRing } from '../ProgressRing';

interface BTechDashboardViewProps {
  dataset: BTechDataset;
  state: BTechPersistedState;
  onSelectYear: (year: BTechYearNumber) => void;
  onToggleSubject: (subjectId: string) => void;
  onNavigate: (tab: BTechNavTab, focusSubjectId?: string) => void;
}

type CategoryFilter = 'all' | BTechSubjectCategory;

const CATEGORY_LABEL: Record<BTechSubjectCategory, string> = {
  core: 'Core',
  elective: 'Elective',
  'non-credit': 'Non-Credit',
};

export function BTechDashboardView({
  dataset,
  state,
  onSelectYear,
  onToggleSubject,
  onNavigate,
}: BTechDashboardViewProps) {
  // Picker stays open and stable even after adding the 1st subject — user controls collapse manually.
  const [pickerOpen, setPickerOpen] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const progress = computeBTechOverallProgress(dataset, state);
  const yearSubjects = getSubjectsForYear(dataset, state.selectedYear);
  const selectedSet = new Set(state.selectedSubjectIds);

  const categoryCounts = {
    all: yearSubjects.length,
    core: yearSubjects.filter((s) => (s.category ?? 'core') === 'core').length,
    elective: yearSubjects.filter((s) => s.category === 'elective').length,
    'non-credit': yearSubjects.filter((s) => s.category === 'non-credit').length,
  };

  const effectiveCategory: CategoryFilter =
    categoryFilter !== 'all' && categoryCounts[categoryFilter] === 0 ? 'all' : categoryFilter;

  const filteredYearSubjects =
    effectiveCategory === 'all'
      ? yearSubjects
      : yearSubjects.filter((s) => (s.category ?? 'core') === effectiveCategory);

  const activeYearMeta = dataset.years.find((y) => y.year === state.selectedYear);
  const addedInActiveYear = yearSubjects.filter((s) => selectedSet.has(s.id)).length;

  // Find nearest upcoming exam across selected subjects
  const upcomingExams = progress.bySubject
    .map((s) => {
      const dateIso = state.subjectExamDates[s.subjectId];
      const quickDays = state.subjectQuickDays[s.subjectId];
      if (dateIso) {
        const days = computeBTechDaysLeft(dateIso);
        return { subject: s, days, label: dateIso };
      }
      if (typeof quickDays === 'number' && quickDays >= 1) {
        return { subject: s, days: quickDays, label: `${quickDays}d limit` };
      }
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.days - b.days);

  const nextExam = upcomingExams[0] ?? null;

  const scrollToPicker = () => {
    setPickerOpen(true);
    window.requestAnimationFrame(() => {
      document.getElementById('btech-subject-picker')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const filterOptions: { id: CategoryFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: categoryCounts.all },
    { id: 'core', label: 'Core', count: categoryCounts.core },
    ...(categoryCounts.elective > 0
      ? [{ id: 'elective' as const, label: 'Elective', count: categoryCounts.elective }]
      : []),
    ...(categoryCounts['non-credit'] > 0
      ? [{ id: 'non-credit' as const, label: 'Non-Credit', count: categoryCounts['non-credit'] }]
      : []),
  ];

  return (
    <div className="space-y-5">
      {/* 1. Welcome Banner (only when empty) OR Progress Summary + My Added Subjects */}
      {!progress.hasSelectedSubjects ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              B.Tech CSE — Apne Current Subjects Add Karo
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Har college mein subjects semester ke hisaab se aage-piche ho sakte hain. Neeche apna <strong>Year</strong> choose karo aur <strong>Core, Elective ya Non-Credit</strong> — jo bhi subjects abhi chal rahe hain unhe select karo. Yeh list hamesha open rahegi taaki aap aaram se multiple subjects add kar sako.
            </p>
          </div>
        </section>
      ) : (
        <>
          {/* Header summary */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
                  B.Tech CSE — My Semester Progress
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {progress.selectedCount} subjects added · {progress.totalCredits} total credits · AKTU NEP 2020
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                {nextExam && (
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-xl sm:text-2xl font-bold text-[#0F4C81] dark:text-blue-400 tabular-nums leading-none">
                      {nextExam.days} <span className="text-xs font-medium text-slate-500 dark:text-slate-400">days left</span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[160px]">
                      Next: {nextExam.subject.name}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Exam Plan
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Selected Subjects Readiness (60% 5-Unit + 40% Exam Saver)
                </span>
                <span className="font-mono text-sm font-bold text-[#0F4C81] dark:text-blue-400 tabular-nums">
                  {progress.overallPct}%
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0F4C81] dark:bg-blue-500 progress-bar-fill"
                  style={{ transform: `scaleX(${progress.overallPct / 100})` }}
                />
              </div>
            </div>
          </section>

          {/* Progress Rings (Strictly calculated on added subjects) */}
          <section aria-label="B.Tech progress summary" className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <ProgressRing
              value={progress.overallPct}
              label="Overall"
              subtitle="Weighted total"
              colorClass="stroke-[#0F4C81] dark:stroke-blue-400"
            />
            <ProgressRing
              value={progress.saverPct}
              label="Exam Saver"
              subtitle={`${progress.saverDone}/${progress.saverTotal} must-do`}
              colorClass="stroke-amber-600 dark:stroke-amber-400"
            />
            <ProgressRing
              value={progress.unitPct}
              label="5 Units"
              subtitle={`${progress.unitDone}/${progress.unitTotal} topics`}
              colorClass="stroke-teal-600 dark:stroke-teal-400"
            />
          </section>

          {/* Selected Subject Cards */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                  <BookOpen className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <span>My Added Subjects</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Sirf aapke add kiye hue subjects yahan track ho rahe hain.
                </p>
              </div>
              <button
                type="button"
                onClick={scrollToPicker}
                className="text-xs font-semibold text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Add More
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {progress.bySubject.map((sub) => {
                const examDateIso = state.subjectExamDates[sub.subjectId];
                const quickDays = state.subjectQuickDays[sub.subjectId];
                const days = examDateIso
                  ? computeBTechDaysLeft(examDateIso)
                  : typeof quickDays === 'number'
                    ? quickDays
                    : null;
                const urgency = days !== null ? classifyBTechUrgency(days) : null;
                const meta = dataset.subjects.find((item) => item.id === sub.subjectId);
                const category = meta?.category ?? 'core';

                return (
                  <div
                    key={sub.subjectId}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/35 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                          {sub.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                          {sub.code} · Year {sub.year} · {sub.credits} Cr
                          {category !== 'core' ? ` · ${CATEGORY_LABEL[category]}` : ''}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#0F4C81] dark:text-blue-400 tabular-nums shrink-0">
                        {sub.overallPct}%
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                          <span>Exam Saver (Must-Do)</span>
                          <span className="font-mono">{sub.saverDone}/{sub.saverTotal} ({sub.saverPct}%)</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-600 dark:bg-amber-400 progress-bar-fill"
                            style={{ transform: `scaleX(${sub.saverPct / 100})` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                          <span>Full 5-Unit Syllabus</span>
                          <span className="font-mono">{sub.unitDone}/{sub.unitTotal} ({sub.unitPct}%)</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-teal-600 dark:bg-teal-400 progress-bar-fill"
                            style={{ transform: `scaleX(${sub.unitPct / 100})` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {urgency ? `${days}d left · ${urgency.label.split(' · ')[0]}` : 'No exam date set'}
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigate('subjects', sub.subjectId)}
                          className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                        >
                          Syllabus &amp; Saver
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('planner', sub.subjectId)}
                          className="text-xs font-semibold text-[#0F4C81] dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {days !== null ? 'View Plan' : 'Set Date'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* 2. STABLE Add / Manage Semester Subjects Picker — NEVER auto-hides when selecting a subject */}
      <section
        id="btech-subject-picker"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden scroll-mt-16"
      >
        <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {progress.hasSelectedSubjects
                ? 'Add / Manage Semester Subjects'
                : 'Select Your Current Semester Subjects'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {activeYearMeta?.title}: {addedInActiveYear}/{yearSubjects.length} selected · Total added: {state.selectedSubjectIds.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            aria-expanded={pickerOpen}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {pickerOpen ? 'Hide List' : 'Show List'}
            {pickerOpen ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>

        {pickerOpen && (
          <div className="px-4 sm:px-5 pb-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
            {/* Step 1: Year Selector */}
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Step 1 · Year Choose Karo
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {dataset.years.map((y) => {
                  const active = state.selectedYear === y.year;
                  const ySubs = getSubjectsForYear(dataset, y.year);
                  const hasExtras = ySubs.some((s) => (s.category ?? 'core') !== 'core');
                  return (
                    <button
                      key={y.year}
                      type="button"
                      onClick={() => onSelectYear(y.year)}
                      className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0F4C81] bg-blue-50 text-[#0F4C81] dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="block text-sm font-bold">{y.title}</span>
                      <span className="block text-[11px] opacity-80 mt-0.5 truncate tabular-nums">
                        {ySubs.length} subjects{hasExtras ? ' · incl. electives' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Category filter + Subject Checklist */}
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Step 2 · Is Semester ke Subjects Select Karo ({activeYearMeta?.title})
                </p>

                {filterOptions.length > 2 && (
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter subjects by category">
                    {filterOptions.map((opt) => {
                      const active = effectiveCategory === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCategoryFilter(opt.id)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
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
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredYearSubjects.map((sub) => {
                  const isAdded = selectedSet.has(sub.id);
                  const category = sub.category ?? 'core';
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onToggleSubject(sub.id)}
                      aria-pressed={isAdded}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                        isAdded
                          ? 'border-teal-600 bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/30'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {sub.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                          {sub.code} · {sub.credits} Cr
                          {sub.electiveGroup
                            ? ` · ${sub.electiveGroup}`
                            : category !== 'core'
                              ? ` · ${CATEGORY_LABEL[category]}`
                              : ''}
                          {` · ${sub.examSaver.length} Saver`}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isAdded
                            ? 'bg-teal-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isAdded ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                        {isAdded ? 'Added' : 'Add'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {progress.hasSelectedSubjects && (
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {state.selectedSubjectIds.length} subject{state.selectedSubjectIds.length === 1 ? '' : 's'} selected. Aur add kar sakte ho ya seedha syllabus dekho.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('subjects')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C81] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Open Full Syllabus &amp; Exam Saver
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 3. Helpful overview cards when nothing selected yet */}
      {!progress.hasSelectedSubjects && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <GraduationCap className="h-4 w-4 text-[#0F4C81] dark:text-blue-400" aria-hidden="true" />
              {dataset.subjects.length} AKTU Subjects
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              28 Core + 17 Electives + 2 Non-Credit audit courses (1st–4th year), complete 5-unit syllabus.
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              Last-Minute Exam Saver
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Har subject ke Must-Do prudent topics aur full syllabus dono ek sath clearly visible.
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <CalendarClock className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              Date-Wise Smart Plan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Apni exam date ya bache hue din daalo — kam time mein sirf Exam Saver priority milegi.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
