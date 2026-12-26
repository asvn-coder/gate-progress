import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Clock,
} from 'lucide-react';
import type { TopicItem } from '../types';

export function LevelBadge({ level }: { level: TopicItem['level'] }) {
  if (level === 'L1') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 whitespace-nowrap shrink-0">
        <Flame className="h-3 w-3" aria-hidden="true" />
        L1 Core
      </span>
    );
  }
  if (level === 'L2') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 whitespace-nowrap shrink-0">
        L2 Very High
      </span>
    );
  }
  if (level === 'L3') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300 whitespace-nowrap shrink-0">
        L3 High-Yield
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap shrink-0">
      {level} Moderate
    </span>
  );
}

export function TopicStatusTags({ topic, completed }: { topic: TopicItem; completed?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {completed && (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 whitespace-nowrap shrink-0">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Completed
        </span>
      )}
      {topic.recent8of8 && (
        <span className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-100/80 px-2 py-0.5 text-xs font-medium text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200 whitespace-nowrap shrink-0">
          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
          8/8 Recent
        </span>
      )}
      {topic.momentum === 'rising' && (
        <span className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300 whitespace-nowrap shrink-0">
          <TrendingUp className="h-3 w-3" aria-hidden="true" />
          Rising +{topic.momentumDeltaPp}pp
        </span>
      )}
      {topic.momentum === 'cooling' && (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap shrink-0">
          <TrendingDown className="h-3 w-3" aria-hidden="true" />
          Cooling {topic.momentumDeltaPp}pp
        </span>
      )}
      {(topic.statusTag.includes('2027') || topic.statusTag === 'New in 2027') && (
        <span className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-800 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300 whitespace-nowrap shrink-0">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {topic.statusTag}
        </span>
      )}
      {topic.retired && (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 whitespace-nowrap shrink-0">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          Retired (Skip)
        </span>
      )}
      {topic.inactiveWatchlist && (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 whitespace-nowrap shrink-0">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Inactive* Watchlist
        </span>
      )}
    </div>
  );
}
