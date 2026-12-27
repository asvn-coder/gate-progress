import { useEffect, useState } from 'react';
import {
  APK_ASSET_NAME,
  GITHUB_RELEASES_API,
  detectInstallEnvironment,
  findApkAssetUrl,
} from '../utils/pwa';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __pwaInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

let cachedApkUrl: string | null | undefined;
let apkFetchPromise: Promise<string | null> | null = null;

async function fetchLiveApkUrl(): Promise<string | null> {
  if (cachedApkUrl !== undefined) return cachedApkUrl;
  if (apkFetchPromise) return apkFetchPromise;
  apkFetchPromise = (async () => {
    try {
      const res = await fetch(GITHUB_RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) {
        cachedApkUrl = null;
        return null;
      }
      const data = await res.json();
      const url = findApkAssetUrl(data);
      cachedApkUrl = url;
      return url;
    } catch {
      cachedApkUrl = null;
      return null;
    } finally {
      apkFetchPromise = null;
    }
  })();
  return apkFetchPromise;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__pwaInstallPrompt ?? null : null
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [apkDownloadUrl, setApkDownloadUrl] = useState<string | null>(
    cachedApkUrl ?? null
  );

  useEffect(() => {
    let active = true;

    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    setIsInstalled(checkStandalone());

    const mq = window.matchMedia('(display-mode: standalone)');
    const onModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) setIsInstalled(true);
    };
    mq.addEventListener?.('change', onModeChange);

    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch {
      inIframe = true;
    }
    const env = detectInstallEnvironment(window.navigator.userAgent || '', inIframe);
    setIsIOS(env.isIOS);
    setIsAndroid(env.isAndroid);
    setIsInAppBrowser(env.isInAppBrowser);
    setIsInIframe(env.isInIframe);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => {
          if (active) setSwReady(true);
        })
        .catch(() => {
          if (active) setSwReady(false);
        });
    }

    if (!env.isIOS) {
      fetchLiveApkUrl().then((url) => {
        if (active && url) setApkDownloadUrl(url);
      });
    }

    if (window.__pwaInstallPrompt) {
      setDeferredPrompt(window.__pwaInstallPrompt);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      window.__pwaInstallPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handlePromptReady = () => {
      setDeferredPrompt(window.__pwaInstallPrompt ?? null);
    };

    const handleAppInstalled = () => {
      window.__pwaInstallPrompt = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
      window.dispatchEvent(new Event('pwa-prompt-ready'));
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('pwa-prompt-ready', handlePromptReady);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      active = false;
      mq.removeEventListener?.('change', onModeChange);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('pwa-prompt-ready', handlePromptReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = deferredPrompt ?? window.__pwaInstallPrompt;
    if (!promptEvent) return 'unavailable';
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      // Per spec, BeforeInstallPromptEvent can only be prompted once.
      window.__pwaInstallPrompt = null;
      setDeferredPrompt(null);
      window.dispatchEvent(new Event('pwa-prompt-ready'));
      if (outcome === 'accepted') {
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      window.__pwaInstallPrompt = null;
      setDeferredPrompt(null);
      window.dispatchEvent(new Event('pwa-prompt-ready'));
      return 'unavailable';
    }
  };

  const triggerApkDownload = (overrideUrl?: string | null): boolean => {
    const url = overrideUrl ?? apkDownloadUrl;
    if (!url) return false;
    const link = document.createElement('a');
    link.href = url;
    link.download = APK_ASSET_NAME;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  };

  const refreshAndDownloadApk = async (): Promise<boolean> => {
    if (apkDownloadUrl) {
      return triggerApkDownload(apkDownloadUrl);
    }
    cachedApkUrl = undefined;
    const url = await fetchLiveApkUrl();
    if (url) {
      setApkDownloadUrl(url);
      return triggerApkDownload(url);
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isAndroid,
    isInAppBrowser,
    isInIframe,
    swReady,
    apkDownloadUrl,
    install,
    triggerApkDownload,
    refreshAndDownloadApk,
  };
}
