# Orzo Translation — Android & iOS apps (Capacitor)

The native apps wrap the **same React + Vite app** in this folder. The web
bundle (`dist/`) is compiled *into* the APK/IPA, so the app starts offline-safe
and does not depend on a website loading inside a WebView. Django is unchanged;
the apps talk to the same `/api/v1` endpoints as the web portal.

| | |
|---|---|
| App name | Orzo Translation |
| App / bundle ID | `com.orzo.translation` |
| Capacitor | 7.x (`capacitor.config.json`) |
| Android | `android/` — minSdk 23, target/compile SDK 35 |
| iOS | `ios/` — iOS 15+, CocoaPods |

> `capacitor.config.json` is JSON (not `.ts`) on purpose: this project uses
> TypeScript 7, which the Capacitor CLI cannot load a `.ts` config with.

---

## 1. How it fits together

```
src/native/platform.ts        isNativeApp, nativePlatform, API_ORIGIN
src/shared/authStorage.ts     session token: sessionStorage (web) / Keychain + Android Keystore (native)
src/native/nativeShell.ts     status bar, splash, keyboard, Android back button, external links, resume
src/native/useNetworkStatus.ts  offline banner + instant refresh on reconnect
src/native/useCallScreen.ts   dark status bar + screen wake-lock during calls
src/native/notifications.ts   incoming-call local notifications, optional FCM/APNs push
```

Everything in `src/native` is a no-op in a normal browser, so the Vercel web
deployment behaves exactly as before.

**API address.** On the web the app keeps using relative `/api/v1` (Vercel
rewrites it to Render). Native apps have no Vercel in front of them, so they
call `VITE_MOBILE_API_ORIGIN` + `/api/v1`. The default is
`https://orzox.vercel.app`, which reuses the existing Vercel rewrite.

**Auth.** Login still returns the same Bearer token from Django. On native it
is stored with `@aparajita/capacitor-secure-storage` (iOS Keychain / Android
Keystore-encrypted) so users stay signed in across app restarts. Logout clears
it. Android backups are disabled so the token never leaves the device.

**LiveKit.** Unchanged: the app asks Django for a short-lived room token
(`/sessions/:id/livekit-token`, `/meetings/:id/join`). No LiveKit key or
secret is in the app. Camera/microphone requests from WebRTC are forwarded by
Capacitor to the native permission prompts (Android runtime permissions, iOS
`NSCameraUsageDescription` / `NSMicrophoneUsageDescription`).

---

## 2. One-time backend / hosting settings (no code changes)

1. **CORS — required.** Native apps send requests from their own origin.
   In Render → *orzo backend* → Environment, extend `CORS_ALLOWED_ORIGINS`
   (comma separated) with:
   ```
   capacitor://localhost,https://localhost
   ```
   (`capacitor://localhost` = iOS, `https://localhost` = Android). Keep the
   existing web origin(s) in the list. Redeploy.
2. **Check the backend host.** `frontend1/vercel.json` rewrites to
   `https://orzox-1.onrender.com`. If your live Django service is a different
   host (e.g. `https://orzox.onrender.com`), either fix the rewrite or build the
   app with `VITE_MOBILE_API_ORIGIN=https://<your-django-host>`.
3. **Security housekeeping.** `render.yaml` contains a plaintext admin
   password value. Move it to a `sync: false` secret in Render and rotate it.

---

## 3. Build settings

Copy `.env.mobile.example` to `.env.mobile` (git-ignored) if you need to change
anything. `npm run build:mobile` builds with `vite --mode mobile`, which loads it.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_MOBILE_API_ORIGIN` | `https://orzox.vercel.app` | Origin serving `/api/v1` for the apps |
| `VITE_ENABLE_PUSH` | `false` | Turn on FCM/APNs registration (see §7) |
| `VITE_PUSH_REGISTER_PATH` | — | Backend path that stores device tokens |

---

## 4. Everyday workflow

```bash
cd frontend1
npm install
npm run build:mobile      # vite build + cap sync (copies dist/ and plugins into android/ & ios/)
```

Run `npm run build:mobile` after **every** web change before building a native
binary. Web deploys (Vercel) are unaffected and still use `npm run build`.

Icons & splash are generated from `assets/` (made from `public/orzo-logo.png`):
replace `assets/icon-only.png`, `assets/icon-foreground.png`,
`assets/splash.png` and run `npm run cap:assets`.

---

## 5. Android — APK & AAB

Requirements: Android Studio (or Android SDK 35 + JDK 21).

**Debug APK (install on a phone for testing)**
```bash
npm run android:apk:debug
# -> android/app/build/outputs/apk/debug/app-debug.apk
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

**Release signing (once).** Create an upload key and keep it safe — losing it
means you cannot update the Play listing:
```bash
keytool -genkeypair -v -keystore android/orzo-upload.jks -alias orzo -keyalg RSA -keysize 2048 -validity 10000
```
Create `android/keystore.properties` (git-ignored):
```
storeFile=orzo-upload.jks
storePassword=...
keyAlias=orzo
keyPassword=...
```

**Release builds**
```bash
npm run android:apk    # android/app/build/outputs/apk/release/app-release.apk
npm run android:aab    # android/app/build/outputs/bundle/release/app-release.aab  (Play Store)
```
Bump the version per upload:
`cd android && ./gradlew bundleRelease -PversionCode=2 -PversionName=1.0.1`

**Play Console:** create the app → upload the `.aab` to Internal testing →
fill Data safety (camera, microphone, account data), content rating, and the
privacy policy URL → promote to Production.

---

## 6. iOS — Xcode & App Store Connect

Requirements: a Mac with Xcode 16+, CocoaPods (`sudo gem install cocoapods`),
an Apple Developer account.

```bash
cd frontend1
npm run build:mobile
cd ios/App && pod install && cd ../..
npm run ios:open            # opens ios/App/App.xcworkspace
```

In Xcode (target **App**):
1. *Signing & Capabilities* → choose your Team; bundle ID `com.orzo.translation`.
2. Add capability **Push Notifications** (only if using remote push) — *Background
   Modes* (Audio, Remote notifications) are already set in `Info.plist`.
3. *General* → set Version (e.g. 1.0.0) and Build (increment per upload).
4. Run on a real iPhone to test camera/mic (the simulator has no camera).
5. *Product → Archive* → *Distribute App* → *App Store Connect* → Upload.
6. In App Store Connect: create the app record, add the build to TestFlight,
   then submit for review with screenshots, privacy details (camera,
   microphone, contact info) and a demo login for the reviewer.

`ITSAppUsesNonExemptEncryption` is set to `false` (standard HTTPS/WebRTC only).

---

## 7. Incoming calls & push notifications

**Works now (no backend change):**
- While the app is open or recently backgrounded, the existing 2–5 s polling
  picks up a new assignment; the app vibrates, and if it is in the background a
  high-priority "Incoming interpretation call" notification is shown.
- Returning to the app or regaining network triggers an immediate refresh.

**Needs backend work for calls while the app is fully closed:**
The OS suspends background apps, so polling stops. Waking the phone requires a
server-sent push. The app side is ready (`src/native/notifications.ts`):
1. Firebase project → add Android app `com.orzo.translation` → put
   `google-services.json` in `android/app/`. For iOS, add an APNs key in
   Firebase (or send via APNs directly) and enable the Push capability.
2. Backend: add an authenticated endpoint (e.g. `POST /api/v1/devices/register`
   with `{token, platform}`) that stores device tokens per user, and send an
   FCM/APNs message when an assignment is created for an interpreter.
3. Build with `VITE_ENABLE_PUSH=true` and
   `VITE_PUSH_REGISTER_PATH=/api/v1/devices/register`.

Do **not** set `VITE_ENABLE_PUSH=true` before `google-services.json` exists —
Android crashes on push registration without it.

For a full-screen "phone call" ringing UI on a locked phone, a later step is
CallKit (iOS, VoIP push) and a full-screen-intent notification (Android).

---

## 8. Testing LiveKit calls on devices

1. Complete §2 (CORS) and install a build on two devices (or one device + web).
2. Sign in as a client/triage desk on one, an interpreter on the other.
3. Start a video request → accept on the interpreter device. Check:
   camera/mic prompts appear once; both sides see/hear each other; mute and
   camera toggles; switching Wi-Fi ↔ mobile data shows "Reconnecting…" and
   recovers; locking the phone keeps audio (iOS background audio); the screen
   stays awake during the call.
4. Repeat for an audio-only request and a group meeting (platform admin).
5. Android: `chrome://inspect` on a desktop can debug a **debug** build's
   WebView (set `webContentsDebuggingEnabled: true` temporarily). iOS: Safari →
   Develop menu.

---

## 9. Mobile UX notes

- `viewport-fit=cover` + `env(safe-area-inset-*)` classes (`safe-top`,
  `safe-inset`, `safe-bottom-pad`, `safe-fab`) keep headers, call controls and
  the support button clear of notches and home indicators.
- Inputs use 16px text on phones so iOS does not zoom on focus.
- Android back button closes drawers/modals first, never ends a call, and
  otherwise sends the app to the background.
- External links (mailto/tel/other sites) open in the system browser.
- Profile photo upload uses the standard file input → native photo picker.
