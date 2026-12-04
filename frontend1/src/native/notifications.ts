/**
 * Incoming-call notification infrastructure.
 *
 * 1. Local notifications (works today, no backend change): when a new call
 *    rings while the app is in the background but still running, the phone
 *    shows a notification and vibrates.
 * 2. Remote push (FCM on Android, APNs on iOS): wakes the phone when the app
 *    is fully closed. The app side is ready; it is switched on with
 *    VITE_ENABLE_PUSH=true once Firebase/APNs are configured and the backend
 *    has an endpoint to store device tokens (see MOBILE.md).
 */
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { isNativeApp, nativePlatform, API_ORIGIN } from './platform';
import { getSessionToken } from '../shared/authStorage';

const CALL_CHANNEL = 'orzo-incoming-calls';
let localReady: Promise<boolean> | null = null;

function ensureLocalNotifications(): Promise<boolean> {
  if (!isNativeApp) return Promise.resolve(false);
  if (!localReady) {
    localReady = (async () => {
      try {
        let perm = await LocalNotifications.checkPermissions();
        if (perm.display === 'prompt' || perm.display === 'prompt-with-rationale') {
          perm = await LocalNotifications.requestPermissions();
        }
        if (perm.display !== 'granted') return false;
        if (nativePlatform === 'android') {
          await LocalNotifications.createChannel({
            id: CALL_CHANNEL,
            name: 'Incoming calls',
            description: 'Rings when a hospital or desk requests you',
            importance: 5,
            visibility: 1,
            vibration: true,
          });
        }
        return true;
      } catch {
        return false;
      }
    })();
  }
  return localReady;
}

/** Ask for notification permission early (interpreters only). */
export function prepareCallNotifications(): void {
  ensureLocalNotifications().catch(() => undefined);
}

/** Show an "Incoming call" notification if the app is not in the foreground. */
export async function notifyIncomingCall(reference: string, body: string): Promise<void> {
  if (!isNativeApp) return;
  Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => undefined);
  if (document.visibilityState === 'visible') return;
  if (!(await ensureLocalNotifications())) return;
  const id = Math.abs([...reference].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 2147483647;
  await LocalNotifications.schedule({
    notifications: [
      {
        id,
        title: 'Incoming interpretation call',
        body,
        channelId: CALL_CHANNEL,
        extra: { reference },
      },
    ],
  }).catch(() => undefined);
}

/**
 * Register for remote push. Only runs when VITE_ENABLE_PUSH === 'true', because
 * Android crashes on register() without google-services.json.
 */
export async function registerRemotePush(onOpen?: () => void): Promise<void> {
  if (!isNativeApp || import.meta.env.VITE_ENABLE_PUSH !== 'true') return;
  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') return;

    await PushNotifications.addListener('registration', async ({ value }) => {
      const path = import.meta.env.VITE_PUSH_REGISTER_PATH as string | undefined;
      if (!path) return;
      const token = getSessionToken();
      await fetch(`${API_ORIGIN}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ token: value, platform: nativePlatform }),
      }).catch(() => undefined);
    });
    await PushNotifications.addListener('pushNotificationActionPerformed', () => onOpen?.());
    await PushNotifications.register();
  } catch {
    // Push is optional; polling and local notifications still work.
  }
}
