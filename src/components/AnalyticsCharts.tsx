import type { PaperDataset } from '../types';
import type { ProgressStats } from '../utils/progress';

interface AnalyticsChartsProps {
  dataset: PaperDataset;
  stats: ProgressStats;
}

const LEVEL_META: Record<string, { label: string; color: string; bg: string }> = {
  L1: { label: 'L1 Guaranteed Core (80–100%)', color: 'bg-red-600 dark:bg-red-500', bg: 'bg-red-100 dark:bg-red-950/50' },
  L2: { label: 'L2 Very High (60–79%)', color: 'bg-amber-500 dark:bg-amber-400', bg: 'bg-amber-100 dark:bg-amber-950/50' },
  L3: { label: 'L3 High-Yield (40–59%)', color: 'bg-teal-600 dark:bg-teal-400', bg: 'bg-teal-100 dark:bg-teal-950/50' },
  L4: { label: 'L4 Moderate (20–39%)', color: 'bg-slate-500 dark:bg-slate-400', bg: 'bg-slate-200 dark:bg-slate-800' },
  L5: { label: 'L5 Low Frequency (5–19%)', color: 'bg-slate-300 dark:bg-slate-600', bg: 'bg-slate-100 dark:bg-slate-800/60' },
};

export function AnalyticsCharts({ dataset, stats }: AnalyticsChartsProps) {
  const maxLevel = Math.max(1, ...stats.levelCounts.map((l) => l.total));
  const rising = dataset.momentum?.rising ?? [];
  const cooling = dataset.momentum?.cooling ?? [];
  const maxDelta = Math.max(
    1,
    ...rising.map((m) => Math.abs(m.deltaPp)),
    ...cooling.map((m) => Math.abs(m.deltaPp))
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Level Distribution Chart */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 print-card">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Level Distribution
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {dataset.topics.length} subtopics
          </span>
        </div>

        {/* Stacked ratio bar */}
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 mb-5" aria-hidden="true">
          {stats.levelCounts.map((l) => {
            const w = dataset.topics.length > 0 ? (l.total / dataset.topics.length) * 100 : 0;
            if (w <= 0) return null;
            return (
              <div
                key={l.level}
                className={`${LEVEL_META[l.level]?.color ?? 'bg-slate-400'} h-full transition-all`}
                style={{ width: `${w}%` }}
                title={`${l.level}: ${l.total}`}
              />
            );
          })}
        </div>

        <div className="space-y-3">
          {stats.levelCounts.map((l) => {
            const meta = LEVEL_META[l.level];
            const widthRatio = Math.max(0, Math.min(1, l.total / maxLevel));
            const doneRatio = l.total > 0 ? Math.max(0, Math.min(1, l.done / l.total)) : 0;
            return (
              <div key={l.level} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                    {meta?.label ?? l.level}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {l.done}/{l.total} done
                  </span>
                </div>
                <div className={`h-2.5 w-full rounded-full overflow-hidden ${meta?.bg ?? 'bg-slate-100'}`}>
                  <div
                    className="relative h-full rounded-full bg-slate-300/60 dark:bg-slate-700/60"
                    style={{ width: `${Math.round(widthRatio * 100)}%` }}
                  >
                    <div
                      className={`h-full rounded-full progress-bar-fill ${meta?.color ?? 'bg-slate-500'}`}
                      style={{ transform: `scaleX(${doneRatio})` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {dataset.isVerified && dataset.levelSummary?.recentWatchlist && (
          <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            0% Recent Watchlist (0/8 in 2022–26): {dataset.levelSummary.recentWatchlist.count} subtopics — {dataset.levelSummary.recentWatchlist.note}.
          </p>
        )}
      </section>

      {/* 2022-2026 Momentum Diverging Bar Chart */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 print-card">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            2022–2026 Momentum Shift
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            vs 2010–20 baseline
          </span>
        </div>

        {rising.length === 0 && cooling.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No verified PYQ momentum dataset loaded for {dataset.code}.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
              Upload a branch JSON file in the Blueprint tab to unlock rising and cooling frequency analytics.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-orange-700 dark:text-orange-400 mb-2">
                Top {rising.length} Rising Subtopics
              </p>
              <div className="space-y-2">
                {rising.map((item) => {
                  const pct = Math.round((Math.abs(item.deltaPp) / maxDelta) * 100);
                  return (
                    <div key={item.rank} className="grid grid-cols-[minmax(0,1fr)_100px_48px] items-center gap-2 text-xs">
                      <span className="truncate text-slate-700 dark:text-slate-300">
                        #{item.rank} {item.label}
                      </span>
                      <div className="h-2 bg-orange-50 dark:bg-orange-950/40 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-orange-500 dark:bg-orange-400 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-right text-orange-700 dark:text-orange-300 tabular-nums">
                        +{item.deltaPp}pp
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                {cooling.length} Cooling Active Subtopics
              </p>
              <div className="space-y-2">
                {cooling.map((item) => {
                  const pct = Math.round((Math.abs(item.deltaPp) / maxDelta) * 100);
                  return (
                    <div key={item.rank} className="grid grid-cols-[minmax(0,1fr)_100px_48px] items-center gap-2 text-xs">
                      <span className="truncate text-slate-700 dark:text-slate-300">
                        #{item.rank} {item.label}
                      </span>
                      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex justify-end">
                        <div
                          className="h-full bg-slate-500 dark:bg-slate-400 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-right text-slate-600 dark:text-slate-400 tabular-nums">
                        {item.deltaPp}pp
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
