# Firebase setup for `@app/mobile`

This app uses Firebase Cloud Messaging (FCM) via
`@react-native-firebase/messaging` for push notifications. Follow the steps
below the **first** time you set up a new environment (dev / staging /
prod). Each environment usually gets its own Firebase project.

## 1. Create the Firebase project

1. Go to <https://console.firebase.google.com> and click **Add project**.
2. Name it (e.g. `ingenio-mobile-dev`). Disable Analytics if you don't
   need it — it's not required for FCM.
3. Wait for the project to provision.

## 2. Add the iOS app

1. In the project dashboard, click **Add app** → iOS.
2. Bundle ID: `com.ingenio.appmobile` (matches `app.json`'s
   `ios.bundleIdentifier`).
3. App nickname: optional.
4. Skip the "Download config file" step in the wizard for now and click
   **Next** through the SDK install / init pages — RN Firebase wires those
   up automatically; you only need the plist.
5. Back on the project overview, open the iOS app's settings and download
   `GoogleService-Info.plist`.
6. Place it at `apps/mobile/GoogleService-Info.plist` (next to `app.json`,
   **not** under `src/`). It is already referenced from `app.json` under
   `expo.ios.googleServicesFile`.

## 3. Add the Android app

1. Click **Add app** → Android.
2. Package name: `com.ingenio.appmobile` (matches `app.json`'s
   `android.package`).
3. SHA-1 is optional for FCM; you can add it later if you also use Firebase
   Auth.
4. Download `google-services.json`.
5. Place it at `apps/mobile/google-services.json` (next to `app.json`).
   Already referenced from `app.json` under
   `expo.android.googleServicesFile`.

## 4. Backend service account (for the API to send messages)

The mobile app only needs the platform config files above. The **backend**
needs a service account to call the FCM HTTP v1 API.

1. Firebase Console → **Project Settings** → **Service accounts**.
2. Click **Generate new private key** → download the JSON.
3. Store its contents (base64-encoded so they survive `.env` parsing) in
   the backend env as `FIREBASE_SERVICE_ACCOUNT_JSON`. The backend
   (Phase 2 — Firebase Admin SDK) reads this to send pushes.
4. Do **not** check the JSON into git.

## 5. Enable the Cloud Messaging API

1. <https://console.cloud.google.com> → select your Firebase project.
2. APIs & Services → Library → search "Firebase Cloud Messaging API" and
   ensure it is **enabled**. (Newer projects have it on by default.)

## 6. iOS-only: APNs auth key

FCM needs an APNs auth key to deliver to iOS devices.

1. <https://developer.apple.com/account> → Certificates, Identifiers &
   Profiles → Keys → **Add a new key** with the **Apple Push Notifications
   service (APNs)** capability.
2. Download the `.p8` once (you can't redownload), note the **Key ID** and
   your **Team ID**.
3. Firebase Console → Project Settings → Cloud Messaging → **Apple app
   configuration** → upload the `.p8` and fill in Key ID + Team ID.

## 7. Build a dev client

Push notifications require native modules — Expo Go cannot run them.
Produce a custom dev build with EAS:

```bash
eas build --profile development --platform ios       # or android
```

EAS picks up the `GoogleService-Info.plist` / `google-services.json` you
added in steps 2 and 3 automatically; no extra configuration is needed.

Install the resulting `.ipa` / `.apk` to your device or simulator, then run
`pnpm --filter @app/mobile dev` to connect Metro.

## 8. Send a test notification

1. Firebase Console → **Cloud Messaging** → **New campaign** → Notifications.
2. Compose a title + body, then click **Send test message** in the right
   panel.
3. Paste the FCM token your dev build prints on startup (the
   `usePushNotifications` hook calls `getToken()` and logs it).
4. Click **Test** — the device should receive the push within a few
   seconds. Foreground delivery hits `onMessage`; background or terminated
   delivery is shown by the OS and routed through the background handler
   in `index.ts`.

## Gotchas

- **Expo Go won't work for FCM.** You must use a development build (step
  7). The auth flows, GraphQL queries, and Socket.IO subscriptions all
  work in Expo Go though — only the native FCM bridge does not.
- **iOS push requires a paid Apple Developer account** to create the APNs
  key. There is no free workaround.
- **Bundle ID mismatch** is the most common silent failure: the value in
  Firebase, in `app.json`, and in your provisioning profile must all
  match `com.ingenio.appmobile` (or whatever you decide to use).
- **Don't commit** `GoogleService-Info.plist`, `google-services.json`, or
  the service-account JSON to git in shared environments. Add them to
  `.gitignore` per environment and inject via EAS secrets in CI.
- **`expo prebuild` is not used here** — Expo's prebuild + RNFirebase
  config plugin handles the native wiring at build time on EAS. If you
  do prebuild locally, regenerate native projects after every plugin
  change.

## Sentry setup

Crash reporting and sourcemap upload are documented separately in
[`SENTRY_SETUP.md`](./SENTRY_SETUP.md). Like Firebase, Sentry is wired
through an Expo config plugin and needs both a DSN (public, baked into
the bundle as `EXPO_PUBLIC_SENTRY_DSN`) and an auth token (private, set
as an EAS secret named `SENTRY_AUTH_TOKEN`).
