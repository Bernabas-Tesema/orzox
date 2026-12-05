/**
 * Native (Android / iOS) shell behaviour. Every function is a no-op on the web.
 */
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';
import { isNativeApp, nativePlatform } from './platform';

/** Components can listen for this and call event.preventDefault() when they handled "back". */
export const BACK_EVENT = 'orzo:native-back';

function isExternalUrl(href: string): boolean {
  try {
    const url = new URL(href, window.location.href);
    if (url.protocol === 'mailto:' || url.protocol === 'tel:') return true;
    return /^https?:$/.test(url.protocol) && url.origin !== window.location.origin;
  } catch {
    return false;
  }
}

async function openExternal(href: string) {
  const url = new URL(href, window.location.href);
  if (url.protocol === 'mailto:' || url.protocol === 'tel:') {
    window.location.href = url.toString();
    return;
  }
  await Browser.open({ url: url.toString(), presentationStyle: 'popover' });
}

export async function initNativeShell(): Promise<void> {
  if (!isNativeApp) return;
  document.documentElement.classList.add('is-native', `is-${nativePlatform}`);

  // App pages use white headers -> dark status-bar text. Call screens switch
  // to light text through setStatusBarTheme('dark').
  setStatusBarTheme('light');

  if (nativePlatform === 'ios') {
    Keyboard.setResizeMode({ mode: KeyboardResize.Native }).catch(() => undefined);
    Keyboard.setAccessoryBarVisible({ isVisible: true }).catch(() => undefined);
  }

  // Open external links in the system browser sheet instead of inside the app.
  document.addEventListener(
    'click',
    (event) => {
      const anchor = (event.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (!isExternalUrl(href)) return;
      event.preventDefault();
      openExternal(href).catch(() => undefined);
    },
    true,
  );
  const nativeOpen = window.open.bind(window);
  window.open = ((url?: string | URL, target?: string, features?: string) => {
    const href = url ? String(url) : '';
    if (href && isExternalUrl(href)) {
      openExternal(href).catch(() => undefined);
      return null;
    }
    return nativeOpen(url as string, target, features);
  }) as typeof window.open;

  // Android hardware back: let the UI close an overlay first, otherwise send
  // the app to the background (never quit mid-call).
  App.addListener('backButton', () => {
    const event = new Event(BACK_EVENT, { cancelable: true });
    const notHandled = window.dispatchEvent(event);
    if (notHandled) App.minimizeApp().catch(() => undefined);
  }).catch(() => undefined);

  // Hide the splash once React has painted.
  requestAnimationFrame(() => {
    setTimeout(() => SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => undefined), 150);
  });
}

/** Run a callback whenever the app returns to the foreground. */
export function onAppResume(callback: () => void): () => void {
  if (!isNativeApp) {
    const handler = () => {
      if (document.visibilityState === 'visible') callback();
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }
  const handle = App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) callback();
  });
  return () => {
    handle.then((h) => h.remove()).catch(() => undefined);
  };
}

/** 'light' = light page behind the status bar (dark icons); 'dark' = dark call screen. */
export function setStatusBarTheme(theme: 'light' | 'dark'): void {
  if (!isNativeApp) return;
  StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }).catch(() => undefined);
  if (nativePlatform === 'android') {
    StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#0a1615' : '#ffffff' }).catch(() => undefined);
  }
}

/** Safety net: hide the native splash after `ms` no matter what. */
export function hideSplashSoon(ms: number): void {
  if (!isNativeApp) return;
  setTimeout(() => {
    SplashScreen.hide().catch(() => undefined);
  }, ms);
}
