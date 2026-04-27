# @app/mobile

Expo (SDK 51) + React Native mobile app for the monorepo.

## 1. Overview

The mobile app mirrors the web client architecturally and shares the same
backend (GraphQL HTTP + GraphQL/Socket.IO subscriptions). Stack:

- **Runtime**: Expo SDK 51, React Native 0.74, TypeScript 5.3
- **Navigation**: React Navigation v6 (`@react-navigation/native`,
  `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`)
- **Server state**: TanStack Query v5 + `graphql-request` v6
- **Client state**: Zustand v4 with token persistence to `expo-secure-store`
- **Forms**: `react-hook-form` + `zod` (via `@hookform/resolvers`)
- **Realtime**: `socket.io-client` for in-app notifications
- **Push notifications**: Firebase Cloud Messaging via
  `@react-native-firebase/messaging` (lazy-loaded — not available in Expo Go)
- **GraphQL Codegen** for typed hooks

## 2. Prerequisites

- Node 20.x and pnpm 9.x (matches the workspace).
- For iOS: Xcode 15+ on macOS; for Android: Android Studio with an emulator.
- Expo account and `eas-cli` for native dev builds: `npm i -g eas-cli`.
- A Firebase project with iOS and Android apps configured (see
  [`FIREBASE_SETUP.md`](./FIREBASE_SETUP.md)).

## 3. Setup

From the repository root:

```bash
pnpm install
cp apps/mobile/.env.example apps/mobile/.env
# edit apps/mobile/.env to point at your backend
```

## 4. Run in dev (Expo Go)

```bash
pnpm --filter @app/mobile dev
```

Metro starts; scan the QR with Expo Go on your phone, or press `i` / `a` in
the terminal to open an iOS Simulator / Android emulator.

> **Note**: Push notifications and FCM do **not** work in Expo Go because
> they require native modules (`@react-native-firebase/*`). Auth, navigation,
> GraphQL queries/mutations, and Socket.IO subscriptions all work normally.
> The `getMessaging()` helper safely returns `null` under Expo Go.

## 5. Run with a development build (full features incl. FCM)

To exercise FCM and any other native module locally, build a custom dev
client and connect to it from Metro:

```bash
# build once per device/simulator
eas build --profile development --platform ios     # or: --platform android

# install the produced .ipa / .apk to your simulator / device, then:
pnpm --filter @app/mobile dev
```

The dev client picks up the running Metro instance the same way Expo Go
does, but the bundle includes native modules.

## 6. GraphQL codegen

```bash
pnpm --filter @app/mobile gen
```

Codegen introspects the running backend at `EXPO_PUBLIC_GRAPHQL_URL` and
regenerates `src/graphql/__generated__.ts` (typed hooks for TanStack Query).
The backend must be reachable from the codegen runner.

For watch mode while iterating: `pnpm --filter @app/mobile gen:watch`.

## 7. Tests

```bash
pnpm --filter @app/mobile test          # one shot
pnpm --filter @app/mobile test:watch    # watch
```

Tests run with Vitest in `node` environment using `pool: forks` /
`singleFork: true`. The native modules that source code touches at module
load time are mocked in `__tests__/setup.ts`:

- `expo-secure-store` (mocked async APIs).
- `react-native` (`AppState`, `Platform`).
- `@react-native-community/netinfo` (`addEventListener`).

Suites currently shipped:

- `__tests__/stores/auth.test.ts` — token + user state, partialize, selectors.
- `__tests__/stores/notifications.test.ts` — toast queue + server feed.
- `__tests__/stores/ui.test.ts` — UI flags.
- `__tests__/stores/socket.test.ts` — connection state machine.
- `__tests__/lib/permissions.test.ts` — `hasPermission` helper.
- `__tests__/lib/secureStorage.test.ts` — Zustand storage adapter.
- `__tests__/lib/gqlFetcher.test.ts` — refresh-token rotation, single
  in-flight refresh, store/queryClient cleanup on refresh failure.
- `__tests__/lib/push.test.ts` — `getMessaging()` returns `null` when the
  native module is unavailable.

## 8. Architecture

The mobile app keeps the same separation as `@app/web`:

- **Server state** lives in TanStack Query, fetched via the typed hooks
  produced by `graphql-codegen` (one file: `src/graphql/__generated__.ts`).
- **Client state** lives in Zustand stores (`src/stores/*`).

The auth store is the only persistent store. It writes **only**
`accessToken`, `refreshToken`, and `fcmToken` to SecureStore (see
`partialize` in `src/stores/auth.ts`). `user` and `permissions` are
intentionally not persisted — they rehydrate on app start via the
`me` query so a stale local copy can never grant or deny access.

## 9. Refresh-token rotation

`src/lib/gqlFetcher.ts` mirrors the web client's behaviour:

1. Each request goes out with the current `accessToken` as a Bearer header.
2. If the response carries `errors[0].extensions.code === "UNAUTHENTICATED"`
   (or HTTP 401), the fetcher transparently runs the refresh mutation, then
   replays the original request once with the new access token.
3. **All concurrent UNAUTHENTICATED failures share a single in-flight
   refresh promise** (`refreshPromise` module-level singleton). This matches
   the backend's reuse-detection — if N requests fail at once, exactly one
   refresh-token call is sent.
4. If the refresh fails, the auth store is cleared (`clear()`) and the
   query cache is wiped (`queryClient.clear()`), forcing the user back to
   the auth stack.

## 10. Navigation

`RootNavigator` (in `src/navigation/RootNavigator.tsx`) switches between:

- **Splash** — shown until the auth store has rehydrated from SecureStore.
- **Auth stack** — `Login`, `RequestPasswordReset`, `ResetPassword`,
  `AcceptInvitation` (entry points are also reachable through deep links).
- **Change password** — forced when `user.mustChangePassword` is true.
- **App tabs** — `Home`, `Notifications`, `Profile`.

Deep links are configured in `src/navigation/linking.ts` against the
`appmobile://` scheme declared in `app.json`:

- `appmobile://reset-password?token=...` → `ResetPassword`
- `appmobile://accept-invitation?token=...` → `AcceptInvitation`

## 11. Push notifications

- `src/lib/push.ts` lazy-`require()`s `@react-native-firebase/messaging` and
  caches the result; in Expo Go (or any environment without the native
  module) it returns `null` and `isFcmAvailable()` is `false`.
- `src/hooks/usePushNotifications.ts` requests permission on app start,
  fetches the FCM token, and calls `useRegisterDeviceTokenMutation` so the
  backend can target this device. It also subscribes to `onMessage`
  (foreground) and `onTokenRefresh` (re-register when FCM rotates).
- `index.ts` registers a background handler with the same lazy guard, so
  builds without FCM (Expo Go, web preview) skip it cleanly.
- `ProfileScreen` calls `useUnregisterDeviceTokenMutation` on logout
  **before** clearing the auth store, so the token is removed from the
  backend even after the access token is gone.

## 12. Deep linking — testing locally

Once a dev build is installed (or via Expo Go for the auth-stack routes),
you can fire deep links manually:

```bash
# iOS Simulator
xcrun simctl openurl booted "appmobile://accept-invitation?token=test"

# Android emulator
adb shell am start -W -a android.intent.action.VIEW \
  -d "appmobile://accept-invitation?token=test"
```

> **Backend note**: the backend currently builds password-reset and
> invitation links from `APP_WEB_URL`, so the email links open the **web**
> app. To deep-link directly into mobile, either point `APP_WEB_URL` at the
> mobile scheme for that environment, or extend the backend to send both a
> web URL and an `appmobile://` URL in the email templates.

## 13. EAS build profiles (`eas.json`)

| Profile       | Distribution | Purpose                                                                                     |
| ------------- | ------------ | ------------------------------------------------------------------------------------------- |
| `development` | `internal`   | Custom dev client with `developmentClient: true`. Use this to debug native modules locally. |
| `preview`     | `internal`   | Internal QA build of the production bundle.                                                 |
| `production`  | store        | Release builds; `autoIncrement: true` on the build number.                                  |

Trigger a build with:

```bash
eas build --profile development --platform ios
eas build --profile preview     --platform android
eas build --profile production  --platform all
```

## 14. Firebase setup

See [`FIREBASE_SETUP.md`](./FIREBASE_SETUP.md) for a step-by-step on
creating the Firebase project, dropping `GoogleService-Info.plist` /
`google-services.json`, and wiring APNs.

## 15. Environment variables

Defined in `.env.example`:

| Variable                                | Description                                             |
| --------------------------------------- | ------------------------------------------------------- |
| `EXPO_PUBLIC_GRAPHQL_URL`               | GraphQL HTTP endpoint                                   |
| `EXPO_PUBLIC_WS_URL`                    | Socket.IO / subscriptions endpoint                      |
| `EXPO_PUBLIC_SENTRY_DSN`                | Sentry DSN — leave empty to disable Sentry in dev       |
| `EXPO_PUBLIC_SENTRY_ENVIRONMENT`        | `development` / `staging` / `production`                |
| `EXPO_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` | Performance traces sample rate (0–1, defaults to `0.1`) |

> Only `EXPO_PUBLIC_*` variables are inlined into the JS bundle. Anything
> else stays on the build machine and is **not** available at runtime.
> Never put secrets into an `EXPO_PUBLIC_*` variable.

## 16. Troubleshooting

### pnpm + Metro

Expo's Metro bundler does not work well with pnpm's symlinked `node_modules`
layout. The workspace root sets `node-linker=hoisted` in `.npmrc` so deps
are physically present (not symlinked). If you see "unable to resolve
module" errors from Metro, verify that `node-linker=hoisted` is set at the
workspace root and re-run `pnpm install`.

`metro.config.js` is also configured to:

- watch the workspace root (`watchFolders`)
- resolve modules from both the app's `node_modules` and the workspace root
- disable hierarchical `node_modules` lookup (`disableHierarchicalLookup`)

### Reset Metro cache

```bash
pnpm --filter @app/mobile dev --clear
```

### Typecheck and tests

```bash
pnpm --filter @app/mobile typecheck
pnpm --filter @app/mobile test
```

### `expo-doctor`

`npx expo-doctor` checks for Expo SDK / dependency mismatches. It needs
to read the Expo config, which currently requires Node 20.x; on Node 24
the firebase config plugin fails to load (this is an Expo SDK 51 + Node 24
incompatibility, not a workspace bug). Run on Node 20:

```bash
nvm use 20
cd apps/mobile && npx expo-doctor
```

Treat warnings as informational — do not auto-bump SDK or RN without a
deliberate upgrade plan.

## 17. Phase 5 hardening — Sentry

Crash + error reporting is wired through [`@sentry/react-native`](https://docs.sentry.io/platforms/react-native/).
The integration is gated by `EXPO_PUBLIC_SENTRY_DSN` — when the DSN is empty
(typical in local dev), `initSentry()` short-circuits and the app runs
without sending any events.

- **Init**: `src/lib/sentry.ts` exports `initSentry()` and a re-exported
  `Sentry` object. `index.ts` calls `initSentry()` as the very first line so
  early native crashes are captured.
- **Error boundary**: `App.tsx` wraps the entire React tree in
  `<Sentry.ErrorBoundary>` (outside `QueryClientProvider`) with a minimal
  inline fallback view. `showDialog={false}` keeps the experience native.
- **`beforeSend` filtering**: expected GraphQL error codes are dropped
  before they reach Sentry — `UNAUTHENTICATED`, `FORBIDDEN`,
  `BAD_USER_INPUT`, `NOT_FOUND`, `MUST_CHANGE_PASSWORD`,
  `TOO_MANY_REQUESTS`. These are normal user flows, not bugs.
- **Sessions**: `enableAutoSessionTracking: true` with a 30s background
  threshold to keep crash-free-session metrics meaningful.

### Expo plugin

`app.json` includes the canonical Sentry expo plugin entry:

```json
[
  "@sentry/react-native/expo",
  {
    "organization": "REPLACE_WITH_SENTRY_ORG",
    "project": "REPLACE_WITH_SENTRY_PROJECT_MOBILE"
  }
]
```

Replace the placeholders with your real Sentry org slug and the project
slug for the mobile app. The plugin runs during `expo prebuild` / EAS Build
and bakes in the native release id used to associate sourcemaps.

### Sourcemap upload during EAS Build

The Sentry CLI uploads sourcemaps as part of the iOS / Android build
phase. The auth token is **not** in `app.json` — it is read from the
`SENTRY_AUTH_TOKEN` env var at build time on the EAS build server.

Create a token at sentry.io with `project:releases` scope, then store it
as an EAS project secret so EAS injects it into every build:

```bash
eas secret:create --scope project --name SENTRY_AUTH_TOKEN --value <your-token>
```

Verify with `eas secret:list`. The plugin also reads `SENTRY_ORG` /
`SENTRY_PROJECT` if you'd rather pass them through env than `app.json`.

For step-by-step Sentry project setup (creating the React Native project,
auth token, and DSN), see [`SENTRY_SETUP.md`](./SENTRY_SETUP.md).

See also: [docs/architecture.md](../../docs/architecture.md), [FIREBASE_SETUP.md](FIREBASE_SETUP.md), [SENTRY_SETUP.md](SENTRY_SETUP.md).
