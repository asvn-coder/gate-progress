import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckSquare,
  Flame,
  PlayCircle,
  Search,
  ShieldCheck,
  Square,
  StickyNote,
  Upload,
} from 'lucide-react';
import type { BlueprintFilterChip, GateMeta, OfficialSyllabusData, PaperDataset, PaperMeta } from '../types';
import { LevelBadge, TopicStatusTags } from './StatusBadges';
import { OfficialSyllabusPanel } from './OfficialSyllabusPanel';
import { buildYouTubeSearchUrl } from '../utils/youtube';
import { computeSyllabusProgress } from '../utils/progress';

interface BlueprintViewProps {
  meta: GateMeta;
  primaryPaper: PaperMeta;
  dataset: PaperDataset;
  syllabusData: OfficialSyllabusData | null;
  completedTopicIds: Record<string, boolean>;
  completedSyllabusIds: Record<string, boolean>;
  bookmarkedTopicIds: Record<string, boolean>;
  topicNotes: Record<string, string>;
  syllabusNotes: Record<string, string>;
  initialQuery?: string;
  initialSubTab?: 'syllabus' | 'blueprint';
  onToggleComplete: (id: string) => void;
  onToggleSyllabusItem: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onSaveNote: (id: string, note: string) => void;
  onSaveSyllabusNote: (id: string, note: string) => void;
  onOpenVerification: () => void;
  onUploadBranchJson: (paperCode: string, jsonText: string) => { ok: boolean; message: string };
}

const FILTER_CHIPS: { key: BlueprintFilterChip; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'must8', label: 'Repeated 8/8' },
  { key: 'l1', label: 'Most Important (L1)' },
  { key: 'l2', label: 'High Chance (L2)' },
  { key: 'rising', label: 'Rising Trend' },
  { key: 'updated2027', label: '2027 Updated' },
  { key: 'incomplete', label: 'Pending' },
  { key: 'hideRetired', label: 'Hide Retired' },
];

export function BlueprintView({
  meta,
  primaryPaper,
  dataset,
  syllabusData,
  completedTopicIds,
  completedSyllabusIds,
  bookmarkedTopicIds,
  topicNotes,
  syllabusNotes,
  initialQuery = '',
  initialSubTab = 'syllabus',
  onToggleComplete,
  onToggleSyllabusItem,
  onToggleBookmark,
  onSaveNote,
  onSaveSyllabusNote,
  onOpenVerification,
  onUploadBranchJson,
}: BlueprintViewProps) {
  const [subTab, setSubTab] = useState<'syllabus' | 'blueprint'>(initialQuery ? 'blueprint' : initialSubTab);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [activeChip, setActiveChip] = useState<BlueprintFilterChip>('all');
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const syllabusProgress = useMemo(
    () => computeSyllabusProgress(primaryPaper.code === 'CS' ? syllabusData : null, completedSyllabusIds),
    [primaryPaper.code, syllabusData, completedSyllabusIds]
  );

  const blueprintStats = useMemo(() => {
    const active = dataset.topics.filter((t) => !t.retired);
    const done = active.filter((t) => completedTopicIds[t.id]).length;
    const repeatedCount = active.filter((t) => t.recent8of8 || t.level === 'L1').length;
    return {
      total: active.length,
      done,
      pct: active.length > 0 ? Math.round((done / active.length) * 100) : 0,
      repeatedCount,
    };
  }, [dataset.topics, completedTopicIds]);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(dataset.topics.map((t) => t.subject)));
    return ['All Subjects', ...unique];
  }, [dataset.topics]);

  // Map topic subjects to the best scratch-to-advanced YouTube channel
  const channelBySubject = useMemo(() => {
    const map = new Map<string, { teacher: string; channel: string }>();
    if (!syllabusData) return map;
    for (const sec of syllabusData.sections) {
      const first = sec.teachers?.[0];
      if (!first) continue;
      map.set(sec.title.toLowerCase(), { teacher: first.name, channel: first.channel });
    }
    return map;
  }, [syllabusData]);

  const getChannelForSubject = (subject: string) => {
    const s = subject.toLowerCase();
    const aliases: Record<string, string> = {
      'em & dm': 'engineering mathematics',
      'c & ds': 'programming and data structures',
      'coa': 'computer organization and architecture',
      'cn': 'computer networks',
      'toc': 'theory of computation',
      'dbms': 'databases',
      'os': 'operating system',
    };
    const key = aliases[s] ?? s;
    for (const [secTitle, info] of channelBySubject.entries()) {
      if (secTitle.includes(key) || key.includes(secTitle)) {
        return info;
      }
    }
    return null;
  };

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dataset.topics.filter((t) => {
      if (subjectFilter !== 'All Subjects' && t.subject !== subjectFilter) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.subject.toLowerCase().includes(q) && !String(t.rank).includes(q)) {
        return false;
      }
      if (activeChip === 'must8') return t.recent8of8;
      if (activeChip === 'l1') return t.level === 'L1';
      if (activeChip === 'l2') return t.level === 'L2';
      if (activeChip === 'rising') return t.momentum === 'rising';
      if (activeChip === 'updated2027') return t.statusTag.includes('2027') || Boolean(t.note2027 && t.note2027.includes('2027'));
      if (activeChip === 'incomplete') return !completedTopicIds[t.id] && !t.retired;
      if (activeChip === 'hideRetired') return !t.retired;
      return true;
    });
  }, [dataset.topics, searchQuery, subjectFilter, activeChip, completedTopicIds]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onUploadBranchJson(dataset.code, text);
    setUploadStatus(res);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Clean Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Syllabus &amp; Repeated Topics ({dataset.code})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Dono sections alag rakhe hain: poora official syllabus aur pichle saalon ke repeated important topics.
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="flex items-center gap-2 shrink-0 no-print">
          {!dataset.isVerified && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload PYQ JSON
            </button>
          )}
          {subTab === 'blueprint' && (
            <button
              type="button"
              onClick={onOpenVerification}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Source Audit
            </button>
          )}
        </div>
      </div>

      {/* Crystal-Clear 2-Section Switcher Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
        <button
          type="button"
          onClick={() => setSubTab('syllabus')}
          className={`text-left rounded-xl border p-4 transition-colors cursor-pointer space-y-2 ${
            subTab === 'syllabus'
              ? 'border-[#0F4C81] dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/35'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <BookOpen className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
              1. Full Official Syllabus
            </span>
            {syllabusProgress && (
              <span className="font-mono text-xs font-bold text-[#0F4C81] dark:text-blue-300 tabular-nums">
                {syllabusProgress.pct}%
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Poora syllabus · Sabhi subjects ke marks weightage · Best YouTube channels (start from scratch)
          </p>
          {syllabusProgress && (
            <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F4C81] dark:bg-blue-400 progress-bar-fill"
                style={{ transform: `scaleX(${syllabusProgress.pct / 100})` }}
              />
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab('blueprint')}
          className={`text-left rounded-xl border p-4 transition-colors cursor-pointer space-y-2 ${
            subTab === 'blueprint'
              ? 'border-[#0F4C81] dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/35'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              2. Repeated &amp; Important Topics
            </span>
            <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {blueprintStats.pct}%
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Last year repeated PYQ topics ({blueprintStats.repeatedCount} most important) · Direct video link
          </p>
          <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 progress-bar-fill"
              style={{ transform: `scaleX(${blueprintStats.pct / 100})` }}
            />
          </div>
        </button>
      </div>

      {subTab === 'syllabus' ? (
        <OfficialSyllabusPanel
          meta={meta}
          primaryPaper={primaryPaper}
          syllabusData={syllabusData}
          completedSyllabusIds={completedSyllabusIds}
          syllabusNotes={syllabusNotes}
          onToggleSyllabusItem={onToggleSyllabusItem}
          onSaveSyllabusNote={onSaveSyllabusNote}
        />
      ) : (
        <div className="space-y-4">
          {/* Explicit Section Heading */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Last Year Repeated &amp; Important Topics ({dataset.code})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {blueprintStats.done}/{blueprintStats.total} done · {dataset.isVerified ? 'Verified 2010–2026 PYQ sets' : 'Custom / template data'}
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
              Showing {filteredTopics.length} topics
            </span>
          </div>

          {uploadStatus && (
            <div
              className={`rounded-lg border px-4 py-2.5 text-xs ${
                uploadStatus.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
              }`}
            >
              {uploadStatus.message}
            </div>
          )}

          {/* Search, Subject Dropdown & Clean Filter Chips */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search repeated topic or subject..."
                  aria-label="Filter topics"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30"
                />
              </div>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter by subject"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30 sm:w-52"
              >
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {FILTER_CHIPS.map((chip) => {
                const active = activeChip === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setActiveChip(chip.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0F4C81] text-white dark:bg-blue-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean Repeated Topics List with Direct Scratch-to-Advanced Video Search */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {filteredTopics.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Is filter mein koi topic nahi mila.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSubjectFilter('All Subjects');
                    setActiveChip('all');
                  }}
                  className="mt-3 text-xs font-medium text-[#0F4C81] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTopics.map((topic) => {
                  const done = Boolean(completedTopicIds[topic.id]);
                  const bookmarked = Boolean(bookmarkedTopicIds[topic.id]);
                  const noteText = topicNotes[topic.id] ?? '';
                  const isNoteOpen = openNoteId === topic.id;
                  const channel = getChannelForSubject(topic.subject);
                  const ytUrl = buildYouTubeSearchUrl(
                    topic.title,
                    channel ? `${channel.teacher} ${channel.channel}` : `GATE CS ${topic.subject}`
                  );

                  return (
                    <li
                      key={topic.id}
                      className={`p-4 transition-colors ${
                        done
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                          : topic.retired
                            ? 'bg-slate-50/70 dark:bg-slate-900/50 opacity-70'
                            : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(topic.id)}
                          className="mt-0.5 shrink-0 min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-slate-400 hover:text-[#0F4C81] dark:hover:text-blue-400 cursor-pointer"
                          aria-label={done ? `Mark ${topic.title} incomplete` : `Mark ${topic.title} complete`}
                          aria-pressed={done}
                        >
                          {done ? (
                            <CheckSquare className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Square className="h-5 w-5" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                                  #{topic.rank}
                                </span>
                                <h3
                                  className={`text-sm font-semibold ${
                                    done
                                      ? 'text-emerald-900 dark:text-emerald-200 line-through decoration-emerald-500/60'
                                      : topic.retired
                                        ? 'text-slate-500 dark:text-slate-400 line-through'
                                        : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  {topic.title}
                                </h3>
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {topic.subject}
                                <span aria-hidden="true"> · </span>
                                {topic.totalSets > 0 ? (
                                  <span className="font-mono tabular-nums">
                                    Repeated {topic.hits}/{topic.totalSets} sets ({topic.chancePct}% chance)
                                  </span>
                                ) : (
                                  <span>Source Needed</span>
                                )}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <LevelBadge level={topic.level} />
                              <button
                                type="button"
                                onClick={() => onToggleBookmark(topic.id)}
                                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                  bookmarked
                                    ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                                    : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                                aria-label={bookmarked ? `Remove bookmark on ${topic.title}` : `Bookmark ${topic.title}`}
                                aria-pressed={bookmarked}
                              >
                                <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setOpenNoteId(isNoteOpen ? null : topic.id)}
                                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                  noteText || isNoteOpen
                                    ? 'text-[#0F4C81] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
                                    : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                                aria-label={`Notes for ${topic.title}`}
                                aria-expanded={isNoteOpen}
                              >
                                <StickyNote className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <TopicStatusTags topic={topic} completed={done} />
                            <a
                              href={ytUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                            >
                              <PlayCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{channel ? `${channel.channel} (Scratch)` : 'Watch on YouTube'}</span>
                            </a>
                          </div>

                          {topic.note2027 && (
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                              {topic.note2027}
                            </p>
                          )}

                          {isNoteOpen && (
                            <div className="pt-1.5">
                              <label className="sr-only" htmlFor={`note-${topic.id}`}>
                                Personal note for {topic.title}
                              </label>
                              <textarea
                                id={`note-${topic.id}`}
                                rows={2}
                                value={noteText}
                                onChange={(e) => onSaveNote(topic.id, e.target.value)}
                                placeholder="Write formula reminders, PYQ years, or weak spots..."
                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
