import { useMemo } from 'react';
import { Calendar, CheckSquare, Printer, Square } from 'lucide-react';
import type { GACommonData, PaperDataset, PrepLevel, TargetMode } from '../types';
import { generateAdaptiveSchedule } from '../utils/scheduler';
import { LevelBadge } from './StatusBadges';

interface SchedulerViewProps {
  dataset: PaperDataset;
  gaData: GACommonData;
  targetDateIso: string;
  dailyHours: number;
  targetMode: TargetMode;
  prepLevel: PrepLevel;
  showRetiredInPlan: boolean;
  completedTopicIds: Record<string, boolean>;
  completedGaIds: Record<string, boolean>;
  onChangeTargetDate: (iso: string) => void;
  onChangeDailyHours: (hours: number) => void;
  onChangeTargetMode: (mode: TargetMode) => void;
  onChangePrepLevel: (level: PrepLevel) => void;
  onToggleShowRetired: (show: boolean) => void;
  onToggleTopicComplete: (id: string) => void;
}

export function SchedulerView({
  dataset,
  gaData,
  targetDateIso,
  dailyHours,
  targetMode,
  prepLevel,
  showRetiredInPlan,
  completedTopicIds,
  completedGaIds,
  onChangeTargetDate,
  onChangeDailyHours,
  onChangeTargetMode,
  onChangePrepLevel,
  onToggleShowRetired,
  onToggleTopicComplete,
}: SchedulerViewProps) {
  const schedule = useMemo(
    () =>
      generateAdaptiveSchedule({
        dataset,
        gaData,
        targetDateIso,
        dailyHours,
        targetMode,
        prepLevel,
        showRetired: showRetiredInPlan,
        completedTopicIds,
        completedGaIds,
      }),
    [
      dataset,
      gaData,
      targetDateIso,
      dailyHours,
      targetMode,
      prepLevel,
      showRetiredInPlan,
      completedTopicIds,
      completedGaIds,
    ]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Time-Adaptive Study Scheduler
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Automatically recalibrates day-by-day workload whenever you tick a topic or adjust available hours.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer no-print"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / Save PDF
        </button>
      </div>

      {/* Controls Panel */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 print-card">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Target Exam Date (GATE 2027/28+)</span>
            <input
              type="date"
              value={targetDateIso}
              onChange={(e) => {
                if (e.target.value) onChangeTargetDate(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Daily Study Hours: <strong className="font-mono text-[#0F4C81] dark:text-blue-400 tabular-nums">{dailyHours} hrs/day</strong>
            </span>
            <input
              type="range"
              min={1}
              max={12}
              step={1}
              value={dailyHours}
              onChange={(e) => onChangeDailyHours(Number(e.target.value))}
              className="w-full accent-[#0F4C81] dark:accent-blue-500 mt-2 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>1h</span>
              <span>6h</span>
              <span>12h</span>
            </div>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Target Mode</span>
            <select
              value={targetMode}
              onChange={(e) => onChangeTargetMode(e.target.value as TargetMode)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="qualify">Qualify / Pass Survival (High-ROI)</option>
              <option value="safe">Safe Score / Good Rank</option>
              <option value="top">Top Rank (Full Coverage)</option>
            </select>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Current Level</span>
            <select
              value={prepLevel}
              onChange={(e) => onChangePrepLevel(e.target.value as PrepLevel)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="beginner">Beginner (1.2× study time)</option>
              <option value="intermediate">Intermediate (1.0× standard)</option>
              <option value="revision">Revision Only (0.5× sprint)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={showRetiredInPlan}
              onChange={(e) => onToggleShowRetired(e.target.checked)}
              className="rounded border-slate-300 accent-[#0F4C81]"
            />
            Show legacy / retired topics (#56, #57, #59) inside study plan
          </label>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {schedule.excludedCount} lower-priority/retired topics automatically excluded
          </span>
        </div>
      </section>

      {/* Active Time-Bucket Banner & Summary Stats */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25 p-4 print-card">
          <p className="text-xs font-medium text-[#0F4C81] dark:text-blue-300">Active Time Bucket</p>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
            {schedule.bucketLabel}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
            {schedule.bucketDescription}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 print-card">
          <p className="text-xs text-slate-500 dark:text-slate-400">Available Time</p>
          <p className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {schedule.totalAvailableHours}h
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            {schedule.daysLeft} days × {dailyHours}h
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 print-card">
          <p className="text-xs text-slate-500 dark:text-slate-400">Remaining Workload</p>
          <p className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {schedule.remainingWorkHours}h
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            {schedule.selectedTopicCount} planned topics
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 print-card">
          <p className="text-xs text-slate-500 dark:text-slate-400">Projected Coverage</p>
          <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            {schedule.projectedCoveragePct}%
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {schedule.remainingWorkHours <= schedule.totalAvailableHours ? 'On track before exam' : 'Tight — consider focus mode'}
          </p>
        </div>
      </section>

      {/* Day-by-Day Checklist */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Day-by-Day Action Checklist
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Showing first {schedule.days.length} of {schedule.daysLeft} days
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {schedule.days.map((day) => (
            <article
              key={day.dayNumber}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 print-card"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Calendar className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Day {day.dayNumber} · {day.dateLabel}
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {day.phase} · {day.allocatedHours}h
                </span>
              </div>

              <ul className="space-y-2">
                {day.items.map((item) => {
                  const isTopic = item.kind === 'topic';
                  const checked = isTopic ? Boolean(completedTopicIds[item.id]) : item.completed;
                  return (
                    <li key={item.id} className="flex items-start gap-2.5 text-xs">
                      {isTopic ? (
                        <button
                          type="button"
                          onClick={() => onToggleTopicComplete(item.id)}
                          className="mt-0.5 shrink-0 text-slate-400 hover:text-[#0F4C81] dark:hover:text-blue-400 cursor-pointer"
                          aria-label={`Toggle ${item.label}`}
                        >
                          {checked ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      ) : (
                        <span className="mt-1 h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0 mx-1" aria-hidden="true" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className={`font-medium ${checked ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                            {item.label}
                          </span>
                          <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {item.hours}h
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{item.sublabel}</span>
                          {item.level && <LevelBadge level={item.level} />}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
