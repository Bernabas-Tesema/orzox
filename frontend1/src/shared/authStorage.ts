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
import { isNativeApp } from '../native/platform';

const TOKEN_KEY = 'orzo-session-token';
const SESSION_KEY = 'orzo-web-session';

let memoryToken: string | null = null;
let memorySignedIn = false;

type SecureStorageApi = {
  get: (key: string) => Promise<unknown>;
  set: (key: string, value: string) => Promise<void>;
  remove: (key: string) => Promise<unknown>;
};
let secure: SecureStorageApi | null = null;

async function loadSecure(): Promise<SecureStorageApi> {
  if (!secure) {
    const mod = await import('@aparajita/capacitor-secure-storage');
    secure = mod.SecureStorage as unknown as SecureStorageApi;
  }
  return secure;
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
    const store = await loadSecure();
    const token = await store.get(TOKEN_KEY);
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
    loadSecure().then((s) => s.set(TOKEN_KEY, token)).catch(() => undefined);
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
    loadSecure().then((s) => s.remove(TOKEN_KEY)).catch(() => undefined);
    return;
  }
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
