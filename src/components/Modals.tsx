import { useState, useMemo } from 'react';
import { Check, Copy, Download, ExternalLink, Search, Share, ShieldCheck, Smartphone, WifiOff, X } from 'lucide-react';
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

function InstallGuideModal({
  open,
  onClose,
  isIOS,
  isAndroid,
  isInAppBrowser,
  isInIframe,
  swReady,
  apkDownloadUrl,
  onDownloadApk,
}: {
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
  isInIframe: boolean;
  swReady: boolean;
  apkDownloadUrl: string | null;
  onDownloadApk: () => void;
}) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl || window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with exact home-screen icon preview */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./pwa-192x192.png"
              alt="GATE CS app icon"
              className="h-11 w-11 rounded-xl shrink-0 border border-slate-200 dark:border-slate-700"
            />
            <div className="min-w-0">
              <h2 id="install-guide-title" className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                Download GATE CS
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Home screen icon · {swReady ? 'Offline ready' : 'Preparing offline'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 -mr-1 -mt-1 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close install guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Instant 1-click APK button whenever release is published */}
        {!isIOS && apkDownloadUrl && (
          <button
            type="button"
            onClick={() => {
              onDownloadApk();
              onClose();
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F4C81] dark:bg-blue-600 py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Download GATE-CS.apk</span>
          </button>
        )}

        {/* Context blocker warning when browser hides 1-tap prompt */}
        {(isInIframe || isInAppBrowser) && !apkDownloadUrl && (
          <div className="rounded-lg border border-amber-300 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/35 p-3.5 space-y-2.5 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
            <p className="font-semibold">
              {isInIframe
                ? 'Direct APK auto-build ready — push to GitHub'
                : 'In-app browser mein install block hota hai'}
            </p>
            <p>
              {isInIframe
                ? 'Direct 1-click GATE-CS.apk download workflow add ho chuka hai. GitHub par push karte hi (~1 min mein) yahi button seedha GATE-CS.apk download karega.'
                : 'WhatsApp / Instagram / Telegram browser install support nahi karta. Menu (⋮) → Open in Chrome / Safari tap karo.'}
            </p>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-900 dark:bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 hover:opacity-90 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Link copied!' : 'Copy App Link'}
            </button>
          </div>
        )}

        {/* Crisp step-by-step instruction */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5 space-y-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
          {isIOS ? (
            <>
              <p className="font-semibold text-slate-900 dark:text-slate-100">iPhone / iPad (Safari)</p>
              <ol className="space-y-1.5 list-decimal list-inside">
                <li>
                  Safari mein neeche{' '}
                  <Share className="h-3.5 w-3.5 inline -mt-0.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />{' '}
                  <strong>Share</strong> tap karo.
                </li>
                <li>
                  <strong>Add to Home Screen</strong> choose karo.
                </li>
                <li>
                  Upar <strong>Add</strong> dabao — screen par <strong>GATE CS</strong> icon aa jayega.
                </li>
              </ol>
            </>
          ) : isAndroid ? (
            <>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Android (Chrome / Edge)</p>
              <ol className="space-y-1.5 list-decimal list-inside">
                <li>
                  Chrome ke upar right mein <strong>3 dots (⋮)</strong> tap karo.
                </li>
                <li>
                  <strong>Install app</strong> ya <strong>Add to Home screen</strong> choose karo.
                </li>
                <li>
                  <strong>Install</strong> dabao — home screen par <strong>GATE CS</strong> icon aa jayega.
                </li>
              </ol>
            </>
          ) : (
            <>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Direct APK / Browser Install</p>
              <ol className="space-y-1.5 list-decimal list-inside">
                <li>
                  <strong>Android APK:</strong> GitHub par push hone ke baad yahi button seedha <strong>GATE-CS.apk</strong> download karega.
                </li>
                <li>
                  <strong>Laptop Chrome / Edge:</strong> <strong>gate-progress.vercel.app</strong> kholo aur address bar mein <strong>Install</strong> icon (⊕) click karo.
                </li>
                <li>
                  <strong>iPhone (Safari):</strong> <strong>Share</strong> → <strong>Add to Home Screen</strong>.
                </li>
              </ol>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
          <a
            href="https://github.com/asvn-coder/gate-progress/releases"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[#0F4C81] dark:text-blue-400 hover:underline pt-2"
          >
            <span>APK Releases page</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300 hover:text-[#0F4C81] dark:hover:text-blue-400 cursor-pointer pt-2"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied!' : 'Copy URL'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`w-full rounded-lg py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            apkDownloadUrl && !isIOS
              ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              : 'bg-[#0F4C81] dark:bg-blue-600 text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500'
          }`}
        >
          {apkDownloadUrl && !isIOS ? 'Close' : 'Samajh gaya'}
        </button>
      </div>
    </div>
  );
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    swReady,
    apkDownloadUrl,
    install,
    refreshAndDownloadApk,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    // 1. Direct 1-click APK download when published (Android or iframe preview)
    if (!isIOS && apkDownloadUrl && (isAndroid || isInIframe || !isInstallable)) {
      await refreshAndDownloadApk();
      return;
    }
    // 2. Native 1-tap PWA install when browser prompt is ready
    if (isInstallable) {
      const outcome = await install();
      if (outcome !== 'unavailable') return;
    }
    // 3. Last-second live check for newly published APK before falling back to guide
    if (!isIOS) {
      const downloaded = await refreshAndDownloadApk();
      if (downloaded) return;
    }
    setShowGuide(true);
  };

  const label = compact
    ? apkDownloadUrl && !isIOS
      ? 'Download'
      : 'Install'
    : apkDownloadUrl && !isIOS
      ? 'Download GATE CS APK'
      : isIOS
        ? 'Install on iOS'
        : 'Download / Install App';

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
        aria-label={label}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInAppBrowser={isInAppBrowser}
        isInIframe={isInIframe}
        swReady={swReady}
        apkDownloadUrl={apkDownloadUrl}
        onDownloadApk={() => {
          void refreshAndDownloadApk();
        }}
      />
    </>
  );
}

export function MobileInstallBanner() {
  const {
    isInstalled,
    isInstallable,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    swReady,
    apkDownloadUrl,
    install,
    refreshAndDownloadApk,
  } = usePWAInstall();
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
    if (!isIOS && apkDownloadUrl && (isAndroid || isInIframe || !isInstallable)) {
      await refreshAndDownloadApk();
      return;
    }
    if (isInstallable) {
      const outcome = await install();
      if (outcome !== 'unavailable') return;
    }
    if (!isIOS) {
      const downloaded = await refreshAndDownloadApk();
      if (downloaded) return;
    }
    setShowGuide(true);
  };

  const showApkReady = Boolean(apkDownloadUrl) && !isIOS;

  return (
    <>
      <div className="lg:hidden bg-blue-50 dark:bg-blue-950/40 border-b border-blue-200/80 dark:border-blue-900/60 px-4 py-2.5 flex items-center justify-between gap-2.5 no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="./pwa-192x192.png"
            alt="GATE CS icon"
            className="h-8 w-8 rounded-lg shrink-0 border border-blue-200/80 dark:border-blue-800/80"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              GATE CS App
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              {showApkReady
                ? 'Direct Android APK download'
                : isInstallable
                  ? '1-tap install · offline icon'
                  : isIOS
                    ? 'Add to Home Screen'
                    : 'Home screen icon · offline'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            {showApkReady || isInstallable ? (
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{showApkReady ? 'Download' : 'Install'}</span>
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

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInAppBrowser={isInAppBrowser}
        isInIframe={isInIframe}
        swReady={swReady}
        apkDownloadUrl={apkDownloadUrl}
        onDownloadApk={() => {
          void refreshAndDownloadApk();
        }}
      />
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
