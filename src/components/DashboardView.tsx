import { AlertTriangle, ArrowRight, BookOpen, Calendar, ExternalLink, Flame, ShieldCheck } from 'lucide-react';
import type { GateMeta, NavTab, OfficialSyllabusData, PaperDataset, PaperMeta } from '../types';
import { computeSyllabusProgress, type ProgressStats } from '../utils/progress';
import { computeDaysLeft } from '../utils/scheduler';
import { computeTwoPaperDeduplication, getPaperScheduleSlots } from '../utils/branchDefaults';
import { ProgressRing } from './ProgressRing';
import { AnalyticsCharts } from './AnalyticsCharts';

interface DashboardViewProps {
  meta: GateMeta;
  primaryPaper: PaperMeta;
  secondaryPaper: PaperMeta | null;
  dataset: PaperDataset;
  syllabusData: OfficialSyllabusData | null;
  completedSyllabusIds: Record<string, boolean>;
  stats: ProgressStats;
  targetDateIso: string;
  streakDays: number;
  onNavigate: (tab: NavTab, query?: string, subTab?: 'syllabus' | 'blueprint') => void;
  onOpenVerification: () => void;
}

export function DashboardView({
  meta,
  primaryPaper,
  secondaryPaper,
  dataset,
  syllabusData,
  completedSyllabusIds,
  stats,
  targetDateIso,
  streakDays,
  onNavigate,
  onOpenVerification,
}: DashboardViewProps) {
  const daysLeft = computeDaysLeft(targetDateIso);
  const paperSlots = getPaperScheduleSlots(meta, primaryPaper.code);
  const dedup = computeTwoPaperDeduplication(primaryPaper, secondaryPaper);
  const syllabusProgress = computeSyllabusProgress(syllabusData, completedSyllabusIds);

  return (
    <div className="space-y-5">
      {/* Compact Header: Paper + Days Left + Study Plan CTA */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 print-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
              {primaryPaper.code} — {primaryPaper.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {primaryPaper.markSplit.label}
              {secondaryPaper ? ` · 2nd Paper: ${secondaryPaper.code}` : ''}
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <div className="text-left sm:text-right">
              <p className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-[#0F4C81] dark:text-blue-400 tabular-nums leading-none">
                {daysLeft} <span className="text-xs font-medium text-slate-500 dark:text-slate-400">days left</span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1">
                Streak: {streakDays}d · {targetDateIso}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('scheduler')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Study Plan
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* High-Priority Overall Progress Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Overall Exam Readiness (GA 15% + Technical 85%)
            </span>
            <span className="font-mono text-sm font-bold text-[#0F4C81] dark:text-blue-400 tabular-nums">
              {stats.overallReadinessPct}%
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0F4C81] dark:bg-blue-500 progress-bar-fill"
              style={{ transform: `scaleX(${stats.overallReadinessPct / 100})` }}
            />
          </div>
        </div>

        {dedup.notes.length > 0 && (
          <div className="mt-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 px-3 py-2 text-xs text-slate-700 dark:text-slate-300">
            <strong className="font-semibold">2-Paper Overlap ({primaryPaper.code} + {secondaryPaper?.code}):</strong>{' '}
            {dedup.notes.join(' ')}
          </div>
        )}
      </section>

      {/* Priority Progress Rings (2x2 mobile, 4-col desktop) */}
      <section aria-label="Progress summary" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <ProgressRing
          value={stats.overallReadinessPct}
          label="Overall Progress"
          subtitle="Weighted readiness"
          colorClass="stroke-[#0F4C81] dark:stroke-blue-400"
        />
        <ProgressRing
          value={syllabusProgress ? syllabusProgress.pct : stats.overallTopicsPct}
          label="Full Syllabus"
          subtitle={
            syllabusProgress
              ? `${syllabusProgress.done}/${syllabusProgress.total} topics`
              : `${stats.activeDone}/${stats.activeTotal} topics`
          }
          colorClass="stroke-teal-600 dark:stroke-teal-400"
        />
        <ProgressRing
          value={stats.mustDoPct}
          label="Repeated Topics"
          subtitle={`${stats.mustDoDone}/${stats.mustDoTotal} must-do`}
          colorClass="stroke-red-600 dark:stroke-red-400"
        />
        <ProgressRing
          value={stats.gaPct}
          label="General Aptitude"
          subtitle={`${stats.gaDone}/${stats.gaTotal} · 15 marks`}
          colorClass="stroke-emerald-600 dark:stroke-emerald-400"
        />
      </section>

      {/* Section 1: Full Official Syllabus Progress (with Marks Weightage) */}
      {syllabusProgress && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 print-card">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="min-w-0">
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <BookOpen className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span>Full Official Syllabus Progress</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {syllabusProgress.done} of {syllabusProgress.total} topics completed · {syllabusProgress.pct}% · Marks weightage shown per subject
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('blueprint', undefined, 'syllabus')}
              className="text-xs font-semibold text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Syllabus
            </button>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-4">
            <div
              className="h-full rounded-full bg-teal-600 dark:bg-teal-400 progress-bar-fill"
              style={{ transform: `scaleX(${syllabusProgress.pct / 100})` }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
            {syllabusProgress.sections.map((sec) => (
              <div key={sec.number} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {sec.number}. {sec.title}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {sec.weightageMarks > 0 ? `~${sec.weightageMarks}m · ` : ''}
                    {sec.done}/{sec.total} ({sec.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400 progress-bar-fill"
                    style={{ transform: `scaleX(${sec.pct / 100})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section 2: Repeated & Important Topics Progress (PYQ) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 print-card">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>Repeated &amp; Important Topics ({primaryPaper.code})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {stats.activeDone} of {stats.activeTotal} high-value PYQ topics completed · {stats.overallTopicsPct}%
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('blueprint', undefined, 'blueprint')}
            className="text-xs font-semibold text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Repeated
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-3.5">
          {stats.bySubject.map((sub) => (
            <div key={sub.subject} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{sub.subject}</span>
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {sub.done}/{sub.total} · {sub.pct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0F4C81] dark:bg-blue-400 progress-bar-fill"
                  style={{ transform: `scaleX(${sub.pct / 100})` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                Most Repeated: {sub.mustDoDone}/{sub.mustDoTotal}
                {sub.avgChance > 0 ? ` · ${sub.avgChance}% avg chance` : ''}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Priority & Momentum Analytics */}
      <AnalyticsCharts dataset={dataset} stats={stats} />

      {/* Exam Pattern & Schedule (Cleanly tucked below progress) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 print-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Exam Info &amp; Marking
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenVerification}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F4C81] dark:hover:text-blue-400 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Source Audit
              </button>
              <a
                href={meta.officialWebsite}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                IIT Madras
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          <p className="inline-flex items-start gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 leading-relaxed">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Negative Marking: MCQ only ({meta.pattern.negativeMarking.mcq1Mark} / {meta.pattern.negativeMarking.mcq2Mark}); MSQ &amp; NAT = 0 (no partial credit)
            </span>
          </p>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {meta.pattern.durationMinutes} mins · {meta.pattern.mode} · {meta.pattern.totalQuestions} Qs ({meta.pattern.gaQuestions} GA + {meta.pattern.subjectQuestions} Subject) · {meta.pattern.totalMarks} Marks
          </p>

          {paperSlots.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-400">
              {paperSlots.map((slot) => (
                <p key={`${slot.date}-${slot.shift}`} className="inline-flex items-center gap-1.5 mr-4 font-mono tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <strong className="text-slate-800 dark:text-slate-200">{slot.dayLabel} {slot.shift}</strong>
                  <span>({slot.time})</span>
                </p>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 print-card">
          <div className="flex items-baseline justify-between gap-2 mb-2.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tentative Exam Schedule
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              Results: {meta.tentativeResultsDate}
            </span>
          </div>
          <div className="overflow-x-auto max-h-48 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white dark:bg-slate-900">
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-1.5 pr-3 font-medium">Date</th>
                  <th className="py-1.5 pr-3 font-medium">Shift</th>
                  <th className="py-1.5 font-medium">Papers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {meta.schedule.map((slot) => {
                  const isCurrent = slot.sessions.some(
                    (sess) => sess === primaryPaper.code || sess.startsWith(primaryPaper.code)
                  );
                  return (
                    <tr
                      key={`${slot.date}-${slot.shift}`}
                      className={isCurrent ? 'bg-blue-50/70 dark:bg-blue-950/30 font-medium' : ''}
                    >
                      <td className="py-1.5 pr-3 whitespace-nowrap font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                        {slot.dayLabel}
                      </td>
                      <td className="py-1.5 pr-3 whitespace-nowrap font-mono text-slate-500 dark:text-slate-400">
                        {slot.shift}
                      </td>
                      <td className="py-1.5 font-mono text-slate-900 dark:text-slate-100">
                        {slot.sessions.join(', ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            {meta.scheduleDisclaimer}
          </p>
        </section>
      </div>
    </div>
  );
}
