import { useMemo, useState } from 'react';
import { CheckSquare, ChevronDown, ChevronUp, ExternalLink, Search, Square } from 'lucide-react';
import type { GACommonData } from '../types';
import { buildYouTubeSearchUrl } from '../utils/youtube';

interface GAHubViewProps {
  gaData: GACommonData;
  completedGaIds: Record<string, boolean>;
  initialQuery?: string;
  onToggleGaItem: (id: string) => void;
}

export function GAHubView({
  gaData,
  completedGaIds,
  initialQuery = '',
  onToggleGaItem,
}: GAHubViewProps) {
  const [subTab, setSubTab] = useState<'syllabus' | 'youtube'>(initialQuery ? 'youtube' : 'syllabus');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [partFilter, setPartFilter] = useState('All Parts');
  const [expandedId, setExpandedId] = useState<string | null>('vr-9');

  const gaAllItems = useMemo(() => gaData.sections.flatMap((s) => s.items), [gaData.sections]);
  const gaDoneCount = useMemo(
    () => gaAllItems.filter((i) => completedGaIds[i.id]).length,
    [gaAllItems, completedGaIds]
  );

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return gaData.reasoningDirectory
      .filter((p) => partFilter === 'All Parts' || p.part === partFilter)
      .map((part) => ({
        ...part,
        topics: part.topics.filter(
          (t) =>
            !q ||
            t.name.toLowerCase().includes(q) ||
            t.teachers.some((teacher) => teacher.toLowerCase().includes(q))
        ),
      }))
      .filter((part) => part.topics.length > 0);
  }, [gaData.reasoningDirectory, searchQuery, partFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            General Aptitude ({gaData.marks} Marks) &amp; Reasoning Hub
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Common across all 30 branches · Repeat rate: {gaData.repeatRate} · {gaDoneCount}/{gaAllItems.length} completed
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('syllabus')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'syllabus'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Official 4 Sections
          </button>
          <button
            type="button"
            onClick={() => setSubTab('youtube')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'youtube'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            YouTube Teachers (30×5)
          </button>
        </div>
      </div>

      {subTab === 'syllabus' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {gaData.sections.map((section) => {
            const done = section.items.filter((i) => completedGaIds[i.id]).length;
            const pct = section.items.length > 0 ? Math.round((done / section.items.length) * 100) : 0;
            return (
              <section
                key={section.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 print-card"
              >
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {section.name}
                    </h2>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {done}/{section.items.length} · {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 progress-bar-fill"
                      style={{ transform: `scaleX(${pct / 100})` }}
                    />
                  </div>
                </div>

                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {section.items.map((item) => {
                    const checked = Boolean(completedGaIds[item.id]);
                    return (
                      <li key={item.id} className="py-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleGaItem(item.id)}
                          className="w-full flex items-start gap-3 text-left cursor-pointer"
                          aria-pressed={checked}
                        >
                          {checked ? (
                            <CheckSquare className="h-4 w-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <Square className="h-4 w-4 mt-0.5 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-sm leading-snug ${
                              checked
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {item.title}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Disclaimer & Optional Base Reference */}
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 p-4 text-xs text-amber-950 dark:text-amber-200 space-y-1.5">
            <p className="font-semibold">Reasoning From Scratch — Free Hinglish YouTube Teachers Guide</p>
            <p className="leading-relaxed">{gaData.disclaimer}</p>
            <p className="text-amber-800 dark:text-amber-300">
              Optional base reference: <strong>{gaData.optionalBaseReference}</strong>.
            </p>
          </div>

          {/* 4 Golden Rules Card */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              4 Golden Rules for Free YouTube Preparation
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {gaData.goldenRules.map((rule) => (
                <div key={rule.number} className="space-y-1">
                  <p className="font-mono text-xs font-semibold text-[#0F4C81] dark:text-blue-400">
                    {rule.number}. {rule.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {rule.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Search & Part Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topic (e.g. Syllogism, Paper Folding) or teacher name..."
                aria-label="Search reasoning topics or teachers"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <select
              value={partFilter}
              onChange={(e) => setPartFilter(e.target.value)}
              aria-label="Filter reasoning part"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 sm:w-64"
            >
              <option value="All Parts">All 3 Parts (30 Topics)</option>
              {gaData.reasoningDirectory.map((p) => (
                <option key={p.part} value={p.part}>
                  {p.part}
                </option>
              ))}
            </select>
          </div>

          {/* 30 Topics Accordion */}
          <div className="space-y-5">
            {filteredParts.map((part) => (
              <section key={part.part} className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {part.part}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{part.badge}</span>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                  {part.topics.map((topic) => {
                    const isOpen = expandedId === topic.id || Boolean(searchQuery.trim());
                    return (
                      <div key={topic.id}>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expandedId === topic.id ? null : topic.id)}
                          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                          aria-expanded={isOpen}
                        >
                          <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {topic.name}
                          </span>
                          <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                            <span>{topic.teachers.length} teachers</span>
                            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-slate-50/50 dark:bg-slate-800/25">
                            {topic.teachers.map((teacher, idx) => (
                              <a
                                key={teacher}
                                href={buildYouTubeSearchUrl(topic.name, teacher)}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200 hover:border-[#0F4C81] dark:hover:border-blue-500 transition-colors"
                              >
                                <span className="truncate">
                                  <span className="font-mono text-slate-400 mr-1.5">{idx + 1}.</span>
                                  {teacher}
                                </span>
                                <ExternalLink className="h-3.5 w-3.5 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
