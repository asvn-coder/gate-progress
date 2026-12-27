import { useMemo, useState } from 'react';
import { BookOpen, CalendarClock, ChevronDown, ChevronUp, ExternalLink, Flame, Sparkles } from 'lucide-react';
import type { BTechDataset, BTechNavTab, BTechPersistedState, BTechUrgency } from '../../btechTypes';
import {
  buildBTechYouTubeUrl,
  formatExactExamDate,
  formatLocalDateIso,
  generateBTechSubjectPlan,
} from '../../utils/btech';

interface BTechPlannerViewProps {
  dataset: BTechDataset;
  state: BTechPersistedState;
  initialFocusSubjectId?: string;
  onSetExamDate: (subjectId: string, dateIso: string) => void;
  onSetQuickDays: (subjectId: string, days: number) => void;
  onClearSchedule: (subjectId: string) => void;
  onToggleTopic: (topicId: string) => void;
  onToggleExamSaver: (saverId: string) => void;
  onNavigate: (tab: BTechNavTab) => void;
}

const URGENCY_TIERS: { id: BTechUrgency; title: string; range: string; desc: string }[] = [
  { id: 'emergency', title: 'Emergency Plan', range: '1 – 2 days', desc: 'Sirf Last-Minute Exam Saver (Must-Do)' },
  { id: 'urgent', title: 'Urgent Focus', range: '3 – 7 days', desc: 'Exam Saver + Unit 1–4 core (3.5-Unit Rule)' },
  { id: 'balanced', title: 'Balanced Plan', range: '8 – 21 days', desc: 'Exam Saver first + all 5 units' },
  { id: 'full', title: 'Full Prep', range: '22+ days', desc: 'Complete 5 units + final saver revision' },
];

const QUICK_DAYS = [1, 2, 3, 5, 7, 10, 15, 30];

export function BTechPlannerView({
  dataset,
  state,
  initialFocusSubjectId,
  onSetExamDate,
  onSetQuickDays,
  onClearSchedule,
  onToggleTopic,
  onToggleExamSaver,
  onNavigate,
}: BTechPlannerViewProps) {
  const selectedSubjects = useMemo(() => {
    const set = new Set(state.selectedSubjectIds);
    return dataset.subjects.filter((s) => set.has(s.id));
  }, [dataset, state.selectedSubjectIds]);

  const [activeSubjectId, setActiveSubjectId] = useState<string>(() => {
    if (initialFocusSubjectId && state.selectedSubjectIds.includes(initialFocusSubjectId)) {
      return initialFocusSubjectId;
    }
    return selectedSubjects[0]?.id ?? '';
  });
  const [showReference, setShowReference] = useState(true);
  const [referenceMode, setReferenceMode] = useState<'both' | 'saver' | 'syllabus'>('both');

  const currentSubject =
    selectedSubjects.find((s) => s.id === activeSubjectId) ?? selectedSubjects[0] ?? null;

  const today = useMemo(() => new Date(), []);
  const todayIso = formatLocalDateIso(today);
  const todayLabel = formatExactExamDate(today);

  const plan = useMemo(() => {
    if (!currentSubject) return null;
    return generateBTechSubjectPlan(currentSubject, state, today);
  }, [currentSubject, state, today]);

  if (selectedSubjects.length === 0 || !currentSubject || !plan) {
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 text-center space-y-3">
        <CalendarClock className="h-8 w-8 text-[#0F4C81] dark:text-blue-400 mx-auto" aria-hidden="true" />
        <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Exam Planner ke liye pehle Subject add karo
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Jaise hi aap apne current semester ke subjects add karoge, yahan har subject ke liye custom exam date ya bache hue din daal kar smart plan generate kar sakte ho.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('subjects')}
          className="inline-flex items-center justify-center rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500 cursor-pointer"
        >
          Open My Subjects
        </button>
      </section>
    );
  }

  const currentExamDate = state.subjectExamDates[currentSubject.id] ?? '';
  const currentQuickDays = state.subjectQuickDays[currentSubject.id];
  const isScheduleSet = Boolean(plan.isScheduleSet);
  const progressPct =
    plan.recommendedCount > 0
      ? Math.round((plan.completedRecommendedCount / plan.recommendedCount) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Subject Picker */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Smart Exam Date Planner
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Exam date fixed nahi hoti — apni date ya exact bache hue din daalo, jitni paas date hogi utne zyada important Exam Saver topics pehle milenge.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {selectedSubjects.map((sub) => {
            const active = sub.id === currentSubject.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setActiveSubjectId(sub.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#0F4C81] bg-[#0F4C81] text-white dark:border-blue-500 dark:bg-blue-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {sub.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 1: Date or Exact Days Left */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Step 1 · Exam Date ya Bache Hue Din Set Karo ({currentSubject.code})
          </h2>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            Today: {todayLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Exact Exam Date (agar datesheet aa gayi ho)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="date"
                min={todayIso}
                value={currentExamDate}
                onChange={(e) => onSetExamDate(currentSubject.id, e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
              {(currentExamDate || currentQuickDays) && (
                <button
                  type="button"
                  onClick={() => onClearSchedule(currentSubject.id)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </label>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Ya Exact Days Left Chuno / Type Karo
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_DAYS.map((d) => {
                const active = !currentExamDate && currentQuickDays === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSetQuickDays(currentSubject.id, d)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0F4C81] bg-blue-50 text-[#0F4C81] dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {d}d
                  </button>
                );
              })}
              <label className="inline-flex items-center gap-1.5 pl-1">
                <span className="sr-only">Custom days remaining</span>
                <input
                  type="number"
                  min={1}
                  max={180}
                  inputMode="numeric"
                  placeholder="Days"
                  value={!currentExamDate && typeof currentQuickDays === 'number' ? currentQuickDays : ''}
                  onChange={(e) => {
                    const n = Number.parseInt(e.target.value, 10);
                    if (Number.isFinite(n) && n >= 1 && n <= 180) {
                      onSetQuickDays(currentSubject.id, n);
                    } else if (e.target.value === '') {
                      onClearSchedule(currentSubject.id);
                    }
                  }}
                  className="w-18 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </label>
            </div>
          </div>
        </div>

        {isScheduleSet && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
              plan.isPastDate
                ? 'border-red-200 bg-red-50/70 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
                : 'border-blue-200/80 bg-blue-50/60 text-slate-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-200'
            }`}
          >
            {plan.isPastDate ? (
              <>
                Purani date select hai ({plan.examDateLabel}). Kripya aaj ya aage ki exam date chuno.
              </>
            ) : plan.isExamToday ? (
              <>
                <strong>Exam Aaj Hai ({plan.examDateLabel})</strong> · 1-day Emergency revision active.
              </>
            ) : (
              <>
                <strong>{todayLabel}</strong> → <strong>{plan.examDateLabel}</strong> ={' '}
                <strong className="font-mono text-[#0F4C81] dark:text-blue-400">
                  {plan.daysLeft} {plan.daysLeft === 1 ? 'day' : 'days'} left
                </strong>{' '}
                → Active: <strong>{URGENCY_TIERS.find((t) => t.id === plan.urgency)?.title}</strong> (
                {URGENCY_TIERS.find((t) => t.id === plan.urgency)?.range})
              </>
            )}
          </div>
        )}
      </section>

      {/* Step 2: Active Mode Cards */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Step 2 · Bache Hue Din ke Hisab se Active Mode
          </h2>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {isScheduleSet
              ? `${plan.daysLeft} ${plan.daysLeft === 1 ? 'day' : 'days'} left · ${plan.sourceLabel}`
              : 'Date / Days not selected yet'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {URGENCY_TIERS.map((tier) => {
            const active = isScheduleSet && plan.urgency === tier.id;
            return (
              <div
                key={tier.id}
                className={`rounded-lg border p-3 space-y-1 transition-colors ${
                  active
                    ? 'border-[#0F4C81] bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/40'
                    : isScheduleSet
                      ? 'border-slate-200 dark:border-slate-800 opacity-55'
                      : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {tier.title}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {tier.range}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                  {tier.desc}
                </p>
                {active && (
                  <p className="text-[11px] font-semibold text-[#0F4C81] dark:text-blue-400 pt-0.5 tabular-nums">
                    Active ({plan.daysLeft} {plan.daysLeft === 1 ? 'day' : 'days'})
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {!isScheduleSet ? (
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 p-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Pehle upar <strong>Step 1</strong> mein apni exact <strong>Exam Date</strong> ya <strong>Days Left</strong> (jaise 2d, 5d, 7d, 10d ya custom number) select karo. Jab tak aap date choose nahi karoge, koi plan forcefully select nahi hoga.
          </div>
        ) : (
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3.5 space-y-2">
            <div className="flex items-start gap-2">
              <Sparkles className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {plan.urgencyLabel}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {plan.urgencyAdvice}
                </p>
                {plan.skippedUnitsNote && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium leading-relaxed">
                    {plan.skippedUnitsNote}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 space-y-1">
              <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                <span>Plan Progress ({plan.recommendedCount} recommended topics)</span>
                <span className="font-mono font-bold text-[#0F4C81] dark:text-blue-400">
                  {plan.completedRecommendedCount}/{plan.recommendedCount} ({progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0F4C81] dark:bg-blue-400 progress-bar-fill"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Step 3: Day-by-Day Action Checklist (shown once schedule is set) */}
      {isScheduleSet && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Step 3 · Aaj Kya Padhna Hai (Day-by-Day Plan)
          </h2>

          <div className="space-y-3">
            {plan.days.map((day) => (
              <div
                key={day.dayNumber}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    Day {day.dayNumber} · {day.dateLabel}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                    {day.phase}
                  </span>
                </div>

                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {day.items.map((item) => {
                    const ytUrl = buildBTechYouTubeUrl(
                      currentSubject.name,
                      currentSubject.teachers[0]?.channel ?? 'AKTU',
                      item.label.replace(/^Unit \d+:\s*/, '')
                    );
                    return (
                      <li key={item.id} className="px-4 py-2.5 flex items-start justify-between gap-3">
                        <label className="flex items-start gap-2.5 flex-1 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={() =>
                              item.kind === 'saver'
                                ? onToggleExamSaver(item.id)
                                : onToggleTopic(item.id)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#0F4C81] shrink-0"
                          />
                          <span
                            className={`text-xs sm:text-sm leading-snug ${
                              item.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {item.kind === 'saver' && (
                              <Flame className="inline h-3.5 w-3.5 text-amber-600 dark:text-amber-400 mr-1 -mt-0.5" aria-hidden="true" />
                            )}
                            {item.label}
                            {item.guaranteed && (
                              <span className="ml-2 font-mono text-[11px] font-semibold text-red-700 dark:text-red-400">
                                · High Repeat
                              </span>
                            )}
                          </span>
                        </label>
                        <a
                          href={ytUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F4C81] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 mt-0.5"
                        >
                          YouTube
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {plan.examDateLabel && !plan.isPastDate && !plan.isExamToday && (
              <div className="rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/30 px-4 py-3 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-teal-800 dark:text-teal-300">
                  Exam Day · {plan.examDateLabel}
                </span>
                <span className="text-teal-700 dark:text-teal-400">
                  Quick formula &amp; diagram recall
                </span>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Step 4: Always-accessible Full Syllabus & End-Time Exam Saver Reference */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
              <span>Full Syllabus &amp; End-Time Exam Saver ({currentSubject.code})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Plan dekhte-dekhte poore 5 units aur saare prudent Must-Do topics yahin se check karo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReference((prev) => !prev)}
            aria-expanded={showReference}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showReference ? 'Hide Reference' : 'Show Full Syllabus & Exam Saver'}
            {showReference ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>

        {showReference && (
          <div className="border-t border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-5 bg-slate-50/40 dark:bg-slate-950/30">
            <div
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1"
              role="group"
              aria-label="Filter syllabus reference"
            >
              {(
                [
                  { id: 'both', label: 'Both (Full + Saver)' },
                  { id: 'saver', label: 'Exam Saver Only' },
                  { id: 'syllabus', label: 'Full 5-Unit Syllabus' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReferenceMode(opt.id)}
                  aria-pressed={referenceMode === opt.id}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                    referenceMode === opt.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {(referenceMode === 'both' || referenceMode === 'saver') && (
              <div className="space-y-2">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Flame className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span>Last-Minute Exam Saver — Must-Do Topics ({currentSubject.examSaver.length})</span>
                </h3>
                <ul className="divide-y divide-amber-200/60 dark:divide-amber-900/40 rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20">
                  {currentSubject.examSaver.map((item) => {
                    const done = Boolean(state.completedExamSaverIds[item.id]);
                    return (
                      <li key={item.id} className="px-3 py-2 flex items-start gap-2.5">
                        <label className="flex items-start gap-2.5 flex-1 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() => onToggleExamSaver(item.id)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-amber-600 shrink-0"
                          />
                          <span
                            className={`text-xs leading-snug ${
                              done
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-800 dark:text-slate-200 font-medium'
                            }`}
                          >
                            {item.text}
                            {item.guaranteed && (
                              <span className="ml-2 font-mono text-[11px] font-semibold text-red-700 dark:text-red-400">
                                · High Repeat
                              </span>
                            )}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {(referenceMode === 'both' || referenceMode === 'syllabus') && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Complete 5-Unit Official Syllabus
                </h3>
                <div className="space-y-2">
                  {currentSubject.units.map((unit) => {
                    const uDone = unit.topics.filter((t) => state.completedTopicIds[t.id]).length;
                    return (
                      <div
                        key={unit.number}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                      >
                        <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            Unit {unit.number}: {unit.title}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {uDone}/{unit.topics.length}
                          </span>
                        </div>
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                          {unit.topics.map((topic) => {
                            const done = Boolean(state.completedTopicIds[topic.id]);
                            return (
                              <li key={topic.id} className="px-3.5 py-2">
                                <label className="flex items-start gap-2.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={done}
                                    onChange={() => onToggleTopic(topic.id)}
                                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600 shrink-0"
                                  />
                                  <span
                                    className={`text-xs leading-relaxed ${
                                      done
                                        ? 'line-through text-slate-400 dark:text-slate-500'
                                        : 'text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {topic.text}
                                  </span>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
