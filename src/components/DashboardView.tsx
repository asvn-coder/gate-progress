import { AlertTriangle, ArrowRight, Calendar, ShieldCheck, ExternalLink } from 'lucide-react';
import type { GateMeta, NavTab, PaperDataset, PaperMeta } from '../types';
import type { ProgressStats } from '../utils/progress';
import { computeDaysLeft } from '../utils/scheduler';
import { computeTwoPaperDeduplication, getPaperScheduleSlots } from '../utils/branchDefaults';
import { ProgressRing } from './ProgressRing';
import { AnalyticsCharts } from './AnalyticsCharts';

interface DashboardViewProps {
  meta: GateMeta;
  primaryPaper: PaperMeta;
  secondaryPaper: PaperMeta | null;
  dataset: PaperDataset;
  stats: ProgressStats;
  targetDateIso: string;
  streakDays: number;
  onNavigate: (tab: NavTab) => void;
  onOpenVerification: () => void;
}

export function DashboardView({
  meta,
  primaryPaper,
  secondaryPaper,
  dataset,
  stats,
  targetDateIso,
  streakDays,
  onNavigate,
  onOpenVerification,
}: DashboardViewProps) {
  const daysLeft = computeDaysLeft(targetDateIso);
  const paperSlots = getPaperScheduleSlots(meta, primaryPaper.code);
  const dedup = computeTwoPaperDeduplication(primaryPaper, secondaryPaper);

  return (
    <div className="space-y-6">
      {/* Primary Hero Anchor: Branch Countdown + Key Actions */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 print-card">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="whitespace-nowrap">{meta.organizingInstitute}</span>
              <span className="whitespace-nowrap">· {primaryPaper.category}</span>
              <span className="whitespace-nowrap">· {dataset.isVerified ? 'Verified 2010–2026 Blueprint' : 'Template / Upload Branch PYQ JSON'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {primaryPaper.code} — {primaryPaper.name}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {primaryPaper.markSplit.label}
              {secondaryPaper ? ` · Secondary Paper: ${secondaryPaper.code}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Negative Marking: MCQ only ({meta.pattern.negativeMarking.mcq1Mark} / {meta.pattern.negativeMarking.mcq2Mark}); MSQ &amp; NAT = 0 (no partial credit in MSQ)
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
            <div className="text-left lg:text-right">
              <p className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-[#0F4C81] dark:text-blue-400 tabular-nums">
                {daysLeft} <span className="text-base font-medium text-slate-500 dark:text-slate-400">days left</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                Target: {targetDateIso} · Streak: {streakDays}d
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('scheduler')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Study Plan
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenVerification}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Source Audit
              </button>
              <button
                type="button"
                onClick={() => onNavigate('archive')}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Archive
              </button>
            </div>
          </div>
        </div>

        {/* Shift Sessions & 2-Paper Deduplication Notice */}
        {(paperSlots.length > 0 || dedup.notes.length > 0) && (
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {paperSlots.map((slot) => (
                <span key={`${slot.date}-${slot.shift}`} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <strong className="text-slate-800 dark:text-slate-200">{slot.dayLabel} {slot.shift}</strong>
                  <span>({slot.time})</span>
                </span>
              ))}
            </div>
            <span className="text-slate-500 dark:text-slate-400">
              {meta.scheduleDisclaimer}
            </span>
          </div>
        )}

        {dedup.notes.length > 0 && (
          <div className="mt-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
            <strong className="font-semibold">2-Paper Deduplication Active ({primaryPaper.code} + {secondaryPaper?.code}):</strong>{' '}
            {dedup.notes.join(' ')}
          </div>
        )}
      </section>

      {/* 4 Animated Circular Progress Rings */}
      <section aria-label="Readiness overview" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <ProgressRing
          value={stats.overallReadinessPct}
          label="Overall Readiness"
          subtitle="Weighted: GA 15% + Subject 85%"
          colorClass="stroke-[#0F4C81] dark:stroke-blue-400"
        />
        <ProgressRing
          value={stats.gaPct}
          label="General Aptitude"
          subtitle={`${stats.gaDone}/${stats.gaTotal} areas · 15 marks`}
          colorClass="stroke-emerald-600 dark:stroke-emerald-400"
        />
        <ProgressRing
          value={stats.overallTopicsPct}
          label="Core Syllabus"
          subtitle={`${stats.activeDone}/${stats.activeTotal} active topics`}
          colorClass="stroke-teal-600 dark:stroke-teal-400"
        />
        <ProgressRing
          value={stats.mustDoPct}
          label="Must-Do (L1 & 8/8)"
          subtitle={`${stats.mustDoDone}/${stats.mustDoTotal} done · ${stats.highChanceCoveredPct}% yield`}
          colorClass="stroke-red-600 dark:stroke-red-400"
        />
      </section>

      {/* Analytics Charts */}
      <AnalyticsCharts dataset={dataset} stats={stats} />

      {/* Subject-wise Completion Bars */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 print-card">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Subject Progress ({primaryPaper.code})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {stats.activeDone} of {stats.activeTotal} active subtopics completed
              {stats.retiredCount > 0 ? ` (${stats.retiredCount} retired excluded)` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('blueprint')}
            className="text-xs font-medium text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open checklist
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-4">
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
                Must-do: {sub.mustDoDone}/{sub.mustDoTotal}
                {sub.avgChance > 0 ? ` · Avg chance ${sub.avgChance}%` : ''}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Split: 2027 Key Updates + Tentative Schedule Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 print-card">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              GATE 2027 Key Update Alerts
            </h2>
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
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
            {meta.keyUpdates2027.map((u, i) => (
              <li key={i} className="py-2.5 leading-relaxed">
                {u}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Exam Pattern: {meta.pattern.durationMinutes} mins · {meta.pattern.mode} · {meta.pattern.totalQuestions} Qs ({meta.pattern.gaQuestions} GA + {meta.pattern.subjectQuestions} Subject) · {meta.pattern.totalMarks} Marks
          </p>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 print-card">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Tentative Exam Schedule
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              Results: {meta.tentativeResultsDate}
            </span>
          </div>
          <div className="overflow-x-auto max-h-60 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-white dark:bg-slate-900">
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 pr-3 font-medium">Shift</th>
                  <th className="py-2 font-medium">Papers</th>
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
                      <td className="py-2 pr-3 whitespace-nowrap font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                        {slot.dayLabel}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap font-mono text-slate-500 dark:text-slate-400">
                        {slot.shift}
                      </td>
                      <td className="py-2 font-mono text-slate-900 dark:text-slate-100">
                        {slot.sessions.join(', ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
            {meta.scheduleDisclaimer}
          </p>
        </section>
      </div>
    </div>
  );
}
