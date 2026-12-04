import { Capacitor } from '@capacitor/core';

/** True when running inside the Android or iOS app (not a browser). */
export const isNativeApp = Capacitor.isNativePlatform();
export const nativePlatform = Capacitor.getPlatform() as 'web' | 'android' | 'ios';

/**
 * Origin used for API calls.
 * - Web: '' (same origin) so Vercel's /api rewrites keep working unchanged.
 * - Native: an absolute https origin, because the app is served from
 *   capacitor://localhost (iOS) or https://localhost (Android).
 *   Defaults to the production web origin, which forwards /api/* to Render
 *   exactly as the website does. Override with VITE_MOBILE_API_ORIGIN.
 */
export const API_ORIGIN: string = isNativeApp
  ? String(import.meta.env.VITE_MOBILE_API_ORIGIN || 'https://orzox.vercel.app').replace(/\/+$/, '')
  : String(import.meta.env.VITE_API_ORIGIN || '').replace(/\/+$/, '');
