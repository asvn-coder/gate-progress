import { useState, useMemo } from 'react';
import { Check, Copy, Download, Search, Share, ShieldCheck, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { CareerData, GACommonData, NavTab, PaperDataset } from '../types';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white shadow-lg no-print"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Offline mode — cached data active</span>
    </div>
  );
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, isInIframe, swReady, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact
            ? 'px-3 py-1.5 text-xs bg-[#0F4C81] text-white hover:bg-[#0B3A63] dark:bg-blue-600 dark:hover:bg-blue-500'
            : 'w-full px-3.5 py-2.5 text-xs bg-[#0F4C81] text-white hover:bg-[#0B3A63] dark:bg-blue-600 dark:hover:bg-blue-500'
        }`}
        aria-label="Install GATE 2027 Prep Hub app"
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Install' : isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-5 w-5 text-[#0F4C81] dark:text-blue-400" aria-hidden="true" />
                <h2 id="install-guide-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Install GATE 2027 Prep Hub
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close install guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              {isInIframe && (
                <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                  <p className="font-semibold">
                    Browser iframe block: Open in a standalone tab to install
                  </p>
                  <p>
                    Chrome / Android do not show the 1-click PWA install popup inside an embedded preview frame. Open this app directly in your browser tab, then click <strong>Install App</strong> (or Chrome ⋮ → <strong>Install app</strong>).
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-amber-100/60 dark:hover:bg-amber-950/50 cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Link copied' : 'Copy app link'}
                  </button>
                </div>
              )}

              {isIOS ? (
                <div className="space-y-2">
                  <p className="font-medium text-slate-900 dark:text-slate-100">iPhone / iPad (Safari)</p>
                  <ol className="space-y-1.5 text-xs leading-relaxed">
                    <li className="flex items-center gap-1.5">
                      <span>1. Tap the</span>
                      <Share className="h-3.5 w-3.5 inline text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      <strong>Share</strong>
                      <span>button in Safari.</span>
                    </li>
                    <li>2. Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>3. Tap <strong>Add</strong> — works offline after first load.</li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-2 text-xs leading-relaxed">
                  <p>
                    <strong>Android Chrome / Edge:</strong> Open the browser menu (⋮) and choose{' '}
                    <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </p>
                  <p>
                    <strong>Desktop Chrome / Edge:</strong> Click the install icon (⊕) on the right side of the address bar, or menu (⋮) → <strong>Install GATE 2027 Prep Hub</strong>.
                  </p>
                  <p>
                    <strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>Offline engine: {swReady ? 'Active & ready' : 'Activating…'}</span>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="text-[#0F4C81] dark:text-blue-400 hover:underline font-medium cursor-pointer"
                >
                  {copied ? 'Copied URL' : 'Copy URL'}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All progress stays locally on your device. Use Export / Import JSON anytime to move data between phone and laptop.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-slate-900 dark:bg-slate-100 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function MobileInstallBanner() {
  const { isInstalled, isInstallable, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('gate2027_install_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('gate2027_install_banner_dismissed', '1');
    } catch {}
  };

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <div className="lg:hidden bg-blue-50 dark:bg-blue-950/40 border-b border-blue-200/80 dark:border-blue-900/60 px-4 py-2.5 flex items-center justify-between gap-2.5 no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <Smartphone className="h-4 w-4 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              Download GATE 27 App
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {isInstallable
                ? '1-tap install · works offline'
                : isIOS
                  ? 'Add to iPhone Home Screen'
                  : 'Install on phone · offline ready'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {isInstallable ? 'Install' : 'How to Install'}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1 rounded-md text-slate-500 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer"
            aria-label="Dismiss install banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="mobile-install-guide-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Mobile par Install kaise karein
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close mobile install guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                <strong>Android (Chrome):</strong> Upar right mein <strong>3 dots (⋮)</strong> tap karo →{' '}
                <strong>&ldquo;Install app&rdquo;</strong> ya <strong>&ldquo;Add to Home screen&rdquo;</strong> choose karo. App phone mein icon ke saath download ho jayegi.
              </p>
              <p>
                <strong>iPhone / iPad (Safari):</strong> Neeche{' '}
                <Share className="h-3.5 w-3.5 inline text-blue-600 dark:text-blue-400" aria-hidden="true" />{' '}
                <strong>Share</strong> icon tap karo → <strong>&ldquo;Add to Home Screen&rdquo;</strong> → <strong>Add</strong>.
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                Note: Agar aap ye link WhatsApp/Instagram in-app browser mein khole ho, to pehle <strong>Open in Chrome / Safari</strong> karo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-lg bg-[#0F4C81] dark:bg-blue-600 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function SourceVerificationModal({
  open,
  onClose,
  dataset,
}: {
  open: boolean;
  onClose: () => void;
  dataset: PaperDataset;
}) {
  if (!open) return null;
  const v = dataset.verification;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-verification-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#0F4C81] dark:text-blue-400 shrink-0" aria-hidden="true" />
            <h2 id="source-verification-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {v.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close source verification dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {dataset.isVerified ? (
          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Archival PDFs</p>
                <p className="text-lg font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{v.totalPdfs}</p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Pages Audited</p>
                <p className="text-lg font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{v.totalPages}</p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Unique Questions</p>
                <p className="text-lg font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{v.uniqueQuestions.toLocaleString()}</p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">Denominator Sets</p>
                <p className="text-lg font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{v.denominatorSets}</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Year Span & Size</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">{v.yearSpan} · {v.totalSizeMb} MB</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Extraction Mode</span>
                <span className="font-medium text-right text-slate-900 dark:text-slate-100">
                  {v.textPdfs} Text PDFs + {v.scannedVisualAudits.length} Scanned Visual Audits ({v.scannedVisualAudits.join(', ')})
                </span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Deduplication</span>
                <span className="font-medium text-right text-slate-900 dark:text-slate-100">{v.deduplicationNote}</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Excluded Missing Years</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">{v.excludedMissingYears.join(', ')}</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-slate-500 dark:text-slate-400">Recent Era (8 Sets)</span>
                <span className="font-medium text-right text-slate-900 dark:text-slate-100">{v.recentEraSets.join(', ')}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {v.gaTrackingNote}
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p className="font-medium text-slate-900 dark:text-slate-100">
              Honest Data Notice: No verified PYQ audit loaded for {dataset.code}.
            </p>
            <p className="text-xs leading-relaxed">
              {v.deduplicationNote} This app never fabricates historical appearance counts or subject-wise average marks.
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function ResetConfirmModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="reset-dialog-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Reset all local progress?
        </h2>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          This clears completed topics, GA checkboxes, personal notes, bookmarks, study streak, and uploaded custom branch JSON from this browser. Export a JSON backup first if you want to keep a copy.
        </p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
          >
            Reset Progress
          </button>
        </div>
      </div>
    </div>
  );
}

export function GlobalSearchModal({
  open,
  onClose,
  dataset,
  gaData,
  careerData,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  dataset: PaperDataset;
  gaData: GACommonData;
  careerData: CareerData;
  onNavigate: (tab: NavTab, query?: string) => void;
}) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { topics: dataset.topics.slice(0, 5), reasoning: [], exams: [] };

    const topics = dataset.topics
      .filter((t) => t.title.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q))
      .slice(0, 6);

    const reasoning = gaData.reasoningDirectory
      .flatMap((part) => part.topics)
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.teachers.some((teacher) => teacher.toLowerCase().includes(q))
      )
      .slice(0, 5);

    const exams = careerData.exams
      .filter((e) => e.name.toLowerCase().includes(q) || e.syllabusPattern.toLowerCase().includes(q))
      .slice(0, 4);

    return { topics, reasoning, exams };
  }, [query, dataset, gaData, careerData]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics, subjects, YouTube teachers, or Govt exams..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {results.topics.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {dataset.code} Blueprint Topics
              </p>
              <div className="space-y-0.5">
                {results.topics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onNavigate('blueprint', query.trim() || t.subject);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="text-sm text-slate-900 dark:text-slate-100 truncate">
                      #{t.rank} {t.title}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                      {t.subject}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.reasoning.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                GA & Reasoning Teachers
              </p>
              <div className="space-y-0.5">
                {results.reasoning.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onNavigate('ga', t.name);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="text-sm text-slate-900 dark:text-slate-100 truncate">{t.name}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">5 teachers</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.exams.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                Career & Govt Exams
              </p>
              <div className="space-y-0.5">
                {results.exams.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => {
                      onNavigate('career');
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="text-sm text-slate-900 dark:text-slate-100 truncate">{e.name}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">{e.overlapTrack}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.topics.length === 0 && results.reasoning.length === 0 && results.exams.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching topics, teachers, or exams found.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
