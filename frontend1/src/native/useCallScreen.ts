import { useEffect } from 'react';
import { setStatusBarTheme } from './nativeShell';

type WakeLockSentinelLike = { release: () => Promise<void> };

/**
 * While a call screen is mounted: light status-bar icons over the dark call UI
 * and keep the screen from sleeping (Screen Wake Lock API, supported by the
 * Android WebView and recent iOS WebKit; silently skipped elsewhere).
 */
export function useCallScreen(): void {
  useEffect(() => {
    setStatusBarTheme('dark');
    let lock: WakeLockSentinelLike | null = null;
    let disposed = false;

    const acquire = async () => {
      try {
        const wakeLock = (navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        }).wakeLock;
        if (!wakeLock || document.visibilityState !== 'visible') return;
        const next = await wakeLock.request('screen');
        if (disposed) next.release().catch(() => undefined);
        else lock = next;
      } catch {
        // Not supported or denied — the call still works.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') acquire();
    };

    acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release().catch(() => undefined);
      setStatusBarTheme('light');
    };
  }, []);
}
