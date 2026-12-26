import { useMemo } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import type { CareerData, CareerFilterPrefs } from '../types';

interface CareerHubViewProps {
  careerData: CareerData;
  filters: CareerFilterPrefs;
  onChangeFilters: (next: CareerFilterPrefs) => void;
}

const RELAXATION_YEARS: Record<CareerFilterPrefs['category'], number> = {
  UR: 0,
  OBC: 3,
  'SC/ST': 5,
  PwD: 10,
};

export function CareerHubView({
  careerData,
  filters,
  onChangeFilters,
}: CareerHubViewProps) {
  const effectiveMaxAgeRef = 30 + RELAXATION_YEARS[filters.category];

  const filteredExams = useMemo(() => {
    return careerData.exams.filter((exam) => {
      if (filters.branchFilter !== 'all' && exam.branch !== filters.branchFilter) {
        if (filters.branchFilter === 'CS/IT' && exam.branch === 'Any Graduate') {
          // CS/IT graduates are eligible for Any Graduate exams too
        } else {
          return false;
        }
      }
      if (filters.stateFilter !== 'all' && exam.state !== filters.stateFilter) return false;
      if (filters.deskPostsOnly && (!exam.deskPost || exam.hasPhysicalTest)) return false;
      if (exam.minGradPct > filters.minGradPct) return false;
      return true;
    });
  }, [careerData.exams, filters]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filteredExams>();
    for (const exam of filteredExams) {
      const list = map.get(exam.category) ?? [];
      list.push(exam);
      map.set(exam.category, list);
    }
    return Array.from(map.entries());
  }, [filteredExams]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Career &amp; Govt Jobs Hub
        </h1>
        <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
          {careerData.packLabel}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {careerData.note}
        </p>
      </div>

      {/* 4 Overlapping Preparation Tracks Matrix */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            4 Overlapping Preparation Tracks (&ldquo;Ek Baar Taiyari, Multiple Exams&rdquo;)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Combine GATE preparation with parallel central and state exams that share core syllabus blocks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {careerData.overlapTracks.map((track) => (
            <div
              key={track.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-4 space-y-1.5"
            >
              <p className="font-mono text-xs font-semibold text-[#0F4C81] dark:text-blue-400">
                {track.id} · {track.title}
              </p>
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                Focus: {track.coreFocus}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Covers: {track.examsCovered}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy-Safe Client-Side Eligibility Filter */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Client-Side Eligibility Filter (Stored Locally Only)
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Showing {filteredExams.length}/{careerData.exams.length} exams
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <label className="block space-y-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">Branch / Degree</span>
            <select
              value={filters.branchFilter}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  branchFilter: e.target.value as CareerFilterPrefs['branchFilter'],
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">All Degrees</option>
              <option value="CS/IT">CS / IT Eligible</option>
              <option value="Any Graduate">Any Graduate Only</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">State Filter</span>
            <select
              value={filters.stateFilter}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  stateFilter: e.target.value as CareerFilterPrefs['stateFilter'],
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="all">All India + UP Sample</option>
              <option value="All India">Central / All India</option>
              <option value="Uttar Pradesh">Uttar Pradesh (Sample)</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Your Age: <strong className="font-mono tabular-nums">{filters.userAge}</strong>
            </span>
            <input
              type="number"
              min={18}
              max={50}
              value={filters.userAge}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  userAge: Math.max(18, Math.min(50, Number(e.target.value) || 23)),
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">Category Relaxation</span>
            <select
              value={filters.category}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  category: e.target.value as CareerFilterPrefs['category'],
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="UR">UR (+0 yrs typical)</option>
              <option value="OBC">OBC (+3 yrs typical)</option>
              <option value="SC/ST">SC/ST (+5 yrs typical)</option>
              <option value="PwD">PwD (+10 yrs typical)</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Your Grad %: <strong className="font-mono tabular-nums">{filters.minGradPct}%</strong>
            </span>
            <input
              type="range"
              min={45}
              max={90}
              step={5}
              value={filters.minGradPct}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  minGradPct: Number(e.target.value),
                })
              }
              className="w-full accent-[#0F4C81] mt-2 cursor-pointer"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
          <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.deskPostsOnly}
              onChange={(e) =>
                onChangeFilters({ ...filters, deskPostsOnly: e.target.checked })
              }
              className="rounded border-slate-300 accent-[#0F4C81]"
            />
            Desk Posts / No Physical or Height Test Only
          </label>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            Approx. ref upper age with {filters.category}: ~{effectiveMaxAgeRef} yrs (for typical 30-yr cap posts; always verify official notice)
          </span>
        </div>
      </section>

      {/* Grouped Exams List */}
      {grouped.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          No exams match your current eligibility filters. Try lowering minimum graduation % or clearing state filter.
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([category, exams]) => (
            <section key={category} className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 px-1">
                {category}
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {exams.map((exam) => {
                  const ageTight = filters.userAge > effectiveMaxAgeRef;
                  return (
                    <article
                      key={exam.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {exam.name}
                          </h4>
                          <span className="font-mono text-[11px] font-medium text-[#0F4C81] dark:text-blue-400 whitespace-nowrap shrink-0">
                            {exam.overlapTrack}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {exam.frequency}
                          <span aria-hidden="true"> · </span>
                          {exam.branch}
                          <span aria-hidden="true"> · </span>
                          {exam.minGradPct > 0 ? `Min ${exam.minGradPct}%` : 'No fixed % note'}
                        </p>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {exam.syllabusPattern}
                        </p>
                        {exam.deskPostsNote && (
                          <p className="text-xs text-emerald-700 dark:text-emerald-400 leading-relaxed">
                            {exam.deskPostsNote}
                          </p>
                        )}
                        <p className={`text-[11px] leading-relaxed ${ageTight ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}>
                          Age note: {exam.ageNote}
                          {ageTight ? ' (check post-specific upper age limit)' : ''}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">{exam.state}</span>
                        <a
                          href={exam.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#0F4C81] dark:text-blue-400 hover:underline"
                        >
                          Official Site
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
