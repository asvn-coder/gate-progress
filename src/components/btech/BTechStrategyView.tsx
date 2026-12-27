import { Award, CheckCircle2, FileText } from 'lucide-react';
import type { BTechDataset } from '../../btechTypes';
import { getSubjectsForYear } from '../../utils/btech';

interface BTechStrategyViewProps {
  dataset: BTechDataset;
}

export function BTechStrategyView({ dataset }: BTechStrategyViewProps) {
  const { examPattern, strategyRules, years } = dataset;

  return (
    <div className="space-y-5">
      {/* Exam Pattern Summary */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AKTU End-Semester Exam Strategy
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {dataset.curriculum}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Units / Subject</p>
            <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
              {examPattern.unitsPerSubject} Units
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">External Exam</p>
            <p className="font-mono text-xl font-bold text-[#0F4C81] dark:text-blue-400 tabular-nums mt-0.5">
              {examPattern.externalMarks} Marks
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Internal (CT + TA)</p>
            <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
              {examPattern.internalMarks} Marks
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 p-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Passing Criteria</p>
            <p className="font-mono text-lg font-bold text-teal-700 dark:text-teal-400 tabular-nums mt-0.5">
              {examPattern.externalPassMarks}/70 · {examPattern.overallPassMarks}/100
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex items-start gap-2 pt-1">
          <FileText className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{examPattern.sectionNote}</span>
        </p>
      </section>

      {/* 4 Passing & Scoring Rules */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {strategyRules.map((rule) => (
          <article
            key={rule.number}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-2"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {rule.number}. {rule.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {rule.detail}
                </p>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Year-by-Year Quick Map */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Award className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
          <span>B.Tech CSE 4-Year Overview</span>
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Year</th>
                <th className="py-2 pr-3 font-medium">Focus</th>
                <th className="py-2 pr-3 font-medium text-right">Core Theory</th>
                <th className="py-2 font-medium text-right">Total Credits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {years.map((y) => {
                const subs = getSubjectsForYear(dataset, y.year);
                const credits = subs.reduce((acc, s) => acc + s.credits, 0);
                return (
                  <tr key={y.year}>
                    <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {y.title}
                    </td>
                    <td className="py-2 pr-3 text-slate-600 dark:text-slate-400">
                      {y.subtitle}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {subs.length}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {credits} cr
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
