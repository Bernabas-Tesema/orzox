import { useEffect, useRef, useState } from 'react';
import { Network } from '@capacitor/network';
import { isNativeApp } from './platform';

/**
 * Online/offline status for web and native. `onReconnect` fires once each time
 * the connection comes back, so callers can refresh data immediately.
 */
export function useNetworkStatus(onReconnect?: () => void): boolean {
  const [online, setOnline] = useState<boolean>(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const reconnectRef = useRef(onReconnect);
  reconnectRef.current = onReconnect;

  useEffect(() => {
    let previous = online;
    const update = (next: boolean) => {
      setOnline(next);
      if (next && !previous) reconnectRef.current?.();
      previous = next;
    };

    if (isNativeApp) {
      Network.getStatus().then((s) => update(s.connected)).catch(() => undefined);
      const handle = Network.addListener('networkStatusChange', (s) => update(s.connected));
      return () => {
        handle.then((h) => h.remove()).catch(() => undefined);
      };
    }

    const on = () => update(true);
    const off = () => update(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return online;
}
