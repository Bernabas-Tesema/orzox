/**
 * Session token storage.
 *
 * Web keeps the original behaviour (sessionStorage, cleared when the tab closes).
 * The native app keeps the token in the iOS Keychain / Android Keystore via
 * @aparajita/capacitor-secure-storage, so interpreters stay signed in when the
 * OS closes the app in the background.
 *
 * Reads are synchronous (from memory); call initAuthStorage() once before the
 * app renders so the in-memory copy is loaded from secure storage.
 */
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { isNativeApp } from '../native/platform';

const TOKEN_KEY = 'orzo-session-token';
const SESSION_KEY = 'orzo-web-session';

let memoryToken: string | null = null;
let memorySignedIn = false;

// Imported statically on purpose. A Capacitor plugin is a Proxy that answers
// every property name, including `then`; returning it from an async function
// (or a dynamic import chain) makes the Promise machinery call
// SecureStorage.then(), which never resolves and froze the app on the splash.
// Always call methods on the plugin directly and never return/await the plugin itself.

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('secure storage timeout')), ms)),
  ]);
}

function webGet(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function initAuthStorage(): Promise<void> {
  if (!isNativeApp) return;
  try {
    const token = await withTimeout(SecureStorage.get(TOKEN_KEY), 4000);
    memoryToken = typeof token === 'string' && token ? token : null;
    memorySignedIn = Boolean(memoryToken);
  } catch {
    memoryToken = null;
    memorySignedIn = false;
  }
}

export function getSessionToken(): string | null {
  return isNativeApp ? memoryToken : webGet(TOKEN_KEY);
}

export function isSessionMarked(): boolean {
  return isNativeApp ? memorySignedIn : webGet(SESSION_KEY) === '1';
}

export function saveSession(token: string): void {
  if (isNativeApp) {
    memoryToken = token;
    memorySignedIn = true;
    SecureStorage.set(TOKEN_KEY, token).catch(() => undefined);
    return;
  }
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // storage unavailable (private mode) — the request still carries the token in memory
  }
}

export function clearSession(): void {
  if (isNativeApp) {
    memoryToken = null;
    memorySignedIn = false;
    SecureStorage.remove(TOKEN_KEY).catch(() => undefined);
    return;
  }
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
