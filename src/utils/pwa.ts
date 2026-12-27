export interface InstallEnvironment {
  isIOS: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
  isInIframe: boolean;
}

export const APK_ASSET_NAME = 'GATE-CS.apk';
export const GITHUB_RELEASES_API =
  'https://api.github.com/repos/asvn-coder/gate-progress/releases?per_page=1';
export const APK_DIRECT_DOWNLOAD_URL =
  'https://github.com/asvn-coder/gate-progress/releases/latest/download/GATE-CS.apk';

const IN_APP_BROWSER_RE =
  /\b(fban|fbav|fb_iab|instagram|whatsapp|line|snapchat|telegram|micromessenger|twitter|linkedinapp|gsa|wv)\b/i;

export function detectInstallEnvironment(userAgent: string, isInIframe: boolean): InstallEnvironment {
  const ua = userAgent.toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isAndroid = /android/.test(ua);
  const isInAppBrowser = IN_APP_BROWSER_RE.test(ua);
  return {
    isIOS,
    isAndroid,
    isInAppBrowser,
    isInIframe,
  };
}

export function findApkAssetUrl(releasePayload: unknown): string | null {
  const release = Array.isArray(releasePayload) ? releasePayload[0] : releasePayload;
  if (!release || typeof release !== 'object') return null;
  const assets = (release as { assets?: unknown }).assets;
  if (!Array.isArray(assets)) return null;
  for (const item of assets) {
    if (!item || typeof item !== 'object') continue;
    const { name, browser_download_url } = item as {
      name?: unknown;
      browser_download_url?: unknown;
    };
    if (
      typeof name === 'string' &&
      name.toLowerCase().endsWith('.apk') &&
      typeof browser_download_url === 'string' &&
      browser_download_url.startsWith('https://')
    ) {
      return browser_download_url;
    }
  }
  return null;
}

export function isInstalledAppContext(params: {
  isStandalone: boolean;
  userAgent: string;
  referrer: string;
  search: string;
  storedNativeFlag?: boolean;
}): boolean {
  if (params.isStandalone || params.storedNativeFlag) return true;
  if (/gatecsapp/i.test(params.userAgent)) return true;
  if (params.referrer.startsWith('android-app://')) return true;
  try {
    const sp = new URLSearchParams(params.search);
    if (sp.get('source') === 'android-app' || sp.get('app') === 'android') {
      return true;
    }
  } catch {}
  return false;
}

export function getInstallActionLabel(
  isInstallable: boolean,
  isIOS: boolean,
  compact = false
): string {
  if (compact) {
    return isInstallable ? 'Install' : 'Install';
  }
  if (isInstallable) return 'Install GATE CS';
  if (isIOS) return 'Install on iOS';
  return 'Install GATE CS';
}
