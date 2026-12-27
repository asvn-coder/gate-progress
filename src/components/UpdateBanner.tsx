import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { APP_VERSION, isNewerVersion } from '../utils/appVersion';

declare global {
  interface Window {
    AndroidApp?: {
      reloadFresh?: () => void;
    };
  }
}

interface RemoteVersionPayload {
  version?: string;
  summary?: string;
}

export function UpdatePopup() {
  const [updateInfo, setUpdateInfo] = useState<{ version: string; summary?: string } | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [updating, setUpdating] = useState(false);

  const checkForUpdate = useCallback(async () => {
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) return;
      const data = (await res.json()) as RemoteVersionPayload;
      if (data?.version && isNewerVersion(data.version, APP_VERSION)) {
        setUpdateInfo({ version: data.version, summary: data.summary });
      }
    } catch {
      // Offline — silently skip update check
    }
  }, []);

  useEffect(() => {
    void checkForUpdate();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate();
      }
    };
    const onSwUpdate = () => {
      setUpdateInfo((prev) => prev ?? { version: 'New', summary: 'Latest app update is ready to load.' });
      setDismissed(false);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    window.addEventListener('gatecs-sw-update', onSwUpdate);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
      window.removeEventListener('gatecs-sw-update', onSwUpdate);
    };
  }, [checkForUpdate]);

  const handleRefreshNow = async () => {
    setUpdating(true);
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          regs.map(async (reg) => {
            await reg.update().catch(() => {});
            reg.waiting?.postMessage({ type: 'SKIP_WAITING' });
          })
        );
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Proceed to reload even if cache cleanup throws
    }
    if (typeof window.AndroidApp?.reloadFresh === 'function') {
      window.AndroidApp.reloadFresh();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(Date.now()));
    window.location.replace(url.toString());
  };

  if (!updateInfo || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-5 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 p-4 shadow-2xl no-print"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 p-2 text-[#0F4C81] dark:text-blue-400 shrink-0">
            <RefreshCw className={`h-4 w-4 ${updating ? 'animate-spin' : ''}`} aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Naya Update Ready hai{updateInfo.version !== 'New' ? ` (v${updateInfo.version})` : ''}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              App dubara download nahi karni padegi — bas neeche button dabao, aapka progress safe rahega.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          aria-label="Dismiss update popup"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={updating}
          onClick={() => {
            void handleRefreshNow();
          }}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F4C81] dark:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63] dark:hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${updating ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{updating ? 'Updating...' : 'Update & Refresh'}</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          Later
        </button>
      </div>
    </div>
  );
}
