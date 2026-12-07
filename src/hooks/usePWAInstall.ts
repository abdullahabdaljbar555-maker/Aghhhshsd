import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms?: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

let capturedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();
let globalListenersAttached = false;

function notifyPromptListeners() {
  for (const fn of promptListeners) {
    fn();
  }
}

/**
 * Attach early global listener before React renders so we never miss
 * Chrome/Edge/Samsung Internet's `beforeinstallprompt` event.
 */
export function initEarlyPwaListeners(): void {
  if (typeof window === 'undefined' || globalListenersAttached) return;
  globalListenersAttached = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    capturedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });

  window.addEventListener('appinstalled', () => {
    capturedDeferredPrompt = null;
    notifyPromptListeners();
  });
}

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const matchStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches;
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return Boolean(matchStandalone || iosStandalone);
}

export interface PwaPlatformDetails {
  isIOS: boolean;
  isIOSSafari: boolean;
  isAndroid: boolean;
  isDesktop: boolean;
  isMacSafari: boolean;
}

export function detectPwaPlatform(): PwaPlatformDetails {
  if (typeof navigator === 'undefined') {
    return {
      isIOS: false,
      isIOSSafari: false,
      isAndroid: false,
      isDesktop: true,
      isMacSafari: false,
    };
  }

  const ua = navigator.userAgent.toLowerCase();
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const isIOS = /iphone|ipad|ipod/.test(ua) || isIPadOS;
  const isIOSSafari =
    isIOS &&
    /safari/.test(ua) &&
    !/crios|fxios|edgios|opios|duckduckgo|gsa|instagram|fban|fbav/.test(ua);
  const isAndroid = /android/.test(ua);
  const isMacSafari =
    !isIOS &&
    /macintosh/.test(ua) &&
    /safari/.test(ua) &&
    !/chrome|chromium|edg|firefox|opr/.test(ua);
  const isDesktop = !isIOS && !isAndroid;

  return { isIOS, isIOSSafari, isAndroid, isDesktop, isMacSafari };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => capturedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneMode());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [platform] = useState<PwaPlatformDetails>(() => detectPwaPlatform());

  useEffect(() => {
    initEarlyPwaListeners();

    const syncPrompt = () => {
      setDeferredPrompt(capturedDeferredPrompt);
    };
    promptListeners.add(syncPrompt);

    const checkStandalone = () => {
      setIsInstalled(detectStandaloneMode());
    };
    checkStandalone();

    const standaloneQuery = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayModeChange = () => checkStandalone();
    standaloneQuery?.addEventListener?.('change', onDisplayModeChange);

    const onInstalled = () => {
      setIsInstalled(true);
      capturedDeferredPrompt = null;
      setDeferredPrompt(null);
    };

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      promptListeners.delete(syncPrompt);
      standaloneQuery?.removeEventListener?.('change', onDisplayModeChange);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = capturedDeferredPrompt || deferredPrompt;
    if (!promptEvent) return 'unavailable';

    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        capturedDeferredPrompt = null;
        setDeferredPrompt(null);
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    canPromptNative: Boolean(deferredPrompt),
    isInstalled,
    isOnline,
    platform,
    install,
  };
}
