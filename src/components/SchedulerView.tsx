import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, CheckSquare, Clock, Printer, Square, AlertCircle } from 'lucide-react';
import type { GACommonData, PaperDataset, PrepLevel, TargetMode, TimeBucket } from '../types';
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

const TIME_TIERS: {
  key: TimeBucket;
  range: string;
  title: string;
  focus: string;
}[] = [
  {
    key: 'emergency',
    range: '≤ 21 Days',
    title: 'Emergency Plan',
    focus: 'Sirf Most Repeated (8/8) & L1 high-marks topics',
  },
  {
    key: 'short',
    range: '22–60 Days',
    title: 'Fast Track',
    focus: 'High-weightage + repeated PYQ topics focus',
  },
  {
    key: 'medium',
    range: '61–120 Days',
    title: 'Balanced Plan',
    focus: 'Core syllabus + PYQ practice + revision',
  },
  {
    key: 'long',
    range: '> 120 Days',
    title: 'Full Prep',
    focus: 'Complete syllabus scratch se + mock tests',
  },
];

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
  const [visibleDays, setVisibleDays] = useState(14);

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

  const onTrack = schedule.remainingWorkHours <= schedule.totalAvailableHours;
  const shownDays = schedule.days.slice(0, visibleDays);

  return (
    <div className="space-y-5">
      {/* Simple Clear Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Smart Study Plan ({dataset.code})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Aapke paas jitne din bache hain, uske hisab se plan automatically ban jata hai.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer no-print self-start sm:self-auto"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print Plan
        </button>
      </div>

      {/* Step 1: Simple Settings */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4 print-card">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
          Step 1 · Apna Time Set Karo
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Exam Date</span>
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
              Daily Hours: <strong className="font-mono text-[#0F4C81] dark:text-blue-400 tabular-nums">{dailyHours} hrs/day</strong>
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
            <span className="font-medium text-slate-700 dark:text-slate-300">Aapka Goal</span>
            <select
              value={targetMode}
              onChange={(e) => onChangeTargetMode(e.target.value as TargetMode)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="qualify">Pass / Qualify (Fastest)</option>
              <option value="safe">Good Rank (Safe Score)</option>
              <option value="top">Top Rank (Full Syllabus)</option>
            </select>
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Preparation Level</span>
            <select
              value={prepLevel}
              onChange={(e) => onChangePrepLevel(e.target.value as PrepLevel)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="beginner">Beginner (Start from scratch)</option>
              <option value="intermediate">Medium (Basics clear)</option>
              <option value="revision">Revision Only (Fast)</option>
            </select>
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer pt-2 border-t border-slate-100 dark:border-slate-800">
          <input
            type="checkbox"
            checked={showRetiredInPlan}
            onChange={(e) => onToggleShowRetired(e.target.checked)}
            className="rounded border-slate-300 accent-[#0F4C81]"
          />
          <span>Purane / retired topics bhi include karo</span>
        </label>
      </section>

      {/* Step 2: Crystal-Clear Auto Strategy Based on Days Left */}
      <section className="space-y-2.5">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
          Step 2 · Bache Hue Din ke Hisab se Active Mode
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {TIME_TIERS.map((tier) => {
            const active = schedule.bucket === tier.key;
            return (
              <div
                key={tier.key}
                className={`rounded-xl border p-3 transition-colors ${
                  active
                    ? 'border-[#0F4C81] dark:border-blue-500 bg-blue-50 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`font-mono text-[11px] font-semibold ${active ? 'text-[#0F4C81] dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'}`}>
                    {tier.range}
                  </span>
                  {active && (
                    <span className="text-[10px] font-semibold text-[#0F4C81] dark:text-blue-300 uppercase">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {tier.title}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                  {tier.focus}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 3: One Simple Plain-Language Summary */}
      <section
        className={`rounded-xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 print-card ${
          onTrack
            ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25'
            : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25'
        }`}
      >
        <div className="flex items-start gap-3">
          {onTrack ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {schedule.daysLeft} din bache hain · {dailyHours}h/din = {schedule.totalAvailableHours}h available
            </h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {onTrack
                ? `Aaram se cover ho jayega! ${schedule.selectedTopicCount} important topics (${schedule.remainingWorkHours}h) exam se pehle complete honge.`
                : `Time thoda tight hai (${schedule.remainingWorkHours}h ka syllabus vs ${schedule.totalAvailableHours}h available). Daily hours badhao ya "Pass / Qualify" goal choose karo.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 pl-8 md:pl-0">
          <div className="text-left md:text-right">
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums leading-none">
              {schedule.projectedCoveragePct}%
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
              Target coverage
            </p>
          </div>
        </div>
      </section>

      {/* Step 4: Clean Day-by-Day Action Checklist */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Step 3 · Aaj Kya Padhna Hai (Day-by-Day Plan)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kisi bhi topic par tick karte hi poora plan apne aap recalculate ho jayega.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {shownDays.length} / {schedule.days.length} days
          </span>
        </div>

        {shownDays.length === 0 ? (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-8 text-center">
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              Saare planned topics complete ho chuke hain! Ab sirf revision aur mock tests do.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {shownDays.map((day) => (
              <article
                key={day.dayNumber}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 print-card"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Calendar className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      Day {day.dayNumber} · {day.dateLabel}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {day.allocatedHours}h
                  </span>
                </div>

                <ul className="space-y-2.5">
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
                          <span className="mt-1.5 h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0 mx-1" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className={`font-medium leading-snug ${checked ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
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
        )}

        {schedule.days.length > visibleDays && (
          <div className="pt-1 text-center no-print">
            <button
              type="button"
              onClick={() => setVisibleDays((prev) => prev + 14)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Show 14 more days ({schedule.days.length - visibleDays} remaining)
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
