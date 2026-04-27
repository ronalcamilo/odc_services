# Sentry setup for `@app/mobile`

This app uses [`@sentry/react-native`](https://docs.sentry.io/platforms/react-native/)
for crash + error reporting and release sourcemap upload. Follow these
steps the first time you set up a new Sentry project (typically once per
environment — dev / staging / prod).

## 1. Create the Sentry project

1. Go to <https://sentry.io> and sign in (or create an org).
2. **Projects** → **Create Project** → choose **React Native**.
3. Name it (e.g. `mobile-prod`) and pick a team. Note the project slug —
   you'll use it as `SENTRY_PROJECT_MOBILE`.

## 2. Get the DSN

1. Project → **Settings** → **Client Keys (DSN)**.
2. Copy the DSN value.
3. Set it on the device / build environment as
   `EXPO_PUBLIC_SENTRY_DSN`. Leave it blank in local dev to disable Sentry
   entirely (`initSentry()` short-circuits).

> The DSN is a public identifier and safe to ship in the bundle, but the
> auth token (next step) is **not** — keep it out of source.

## 3. Create the auth token (for sourcemap upload)

1. User dropdown → **User Auth Tokens** (or **Settings → Auth Tokens**).
2. **Create New Token** with at least the `project:releases` scope (also
   `org:read` if you use `SENTRY_ORG` / `SENTRY_PROJECT` env vars).
3. Copy it once — you cannot view it again.

Store the token as an EAS project secret so it is injected into every
build on Expo's build servers:

```bash
eas secret:create --scope project --name SENTRY_AUTH_TOKEN --value <your-token>
```

Verify with `eas secret:list`. **Do not** commit the token, and **do not**
put it into `app.json` or `.env` (it would be inlined into the JS bundle
or git history).

## 4. Wire `app.json`

`app.json`'s `plugins` array already includes the Sentry expo plugin:

```json
[
  "@sentry/react-native/expo",
  {
    "organization": "REPLACE_WITH_SENTRY_ORG",
    "project": "REPLACE_WITH_SENTRY_PROJECT_MOBILE"
  }
]
```

Replace `REPLACE_WITH_SENTRY_ORG` with your Sentry org slug (visible in
the URL: `https://sentry.io/organizations/<org-slug>/`) and
`REPLACE_WITH_SENTRY_PROJECT_MOBILE` with the project slug from step 1.

## 5. Environment variables

Append to `.env` (or your EAS environment configuration):

```
EXPO_PUBLIC_SENTRY_DSN=https://...ingest.sentry.io/...
EXPO_PUBLIC_SENTRY_ENVIRONMENT=production
EXPO_PUBLIC_SENTRY_TRACES_SAMPLE_RATE=0.1
```

Only `EXPO_PUBLIC_*` variables are inlined into the JS bundle. Set
`SENTRY_AUTH_TOKEN` as an EAS secret (step 3), **not** with the
`EXPO_PUBLIC_` prefix.

| Variable                                | Where it lives          |
| --------------------------------------- | ----------------------- |
| `EXPO_PUBLIC_SENTRY_DSN`                | `.env` (per env)        |
| `EXPO_PUBLIC_SENTRY_ENVIRONMENT`        | `.env` (per env)        |
| `EXPO_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` | `.env` (per env)        |
| `SENTRY_AUTH_TOKEN`                     | EAS secret (build only) |

## 6. Sourcemap upload during EAS Build

With the Sentry expo plugin registered and `SENTRY_AUTH_TOKEN` set as an
EAS secret, sourcemaps upload automatically as part of the iOS / Android
build phase — no extra hooks needed.

To verify after a build:

1. Sentry → your project → **Settings** → **Source Maps**.
2. The most recent release should list `index.android.bundle.map` and
   `main.jsbundle.map` (the names depend on the build platform).
3. Trigger a test crash from the dev build and confirm the stack trace
   in Sentry shows TypeScript symbols, not minified JS positions.

If the upload step is silently skipped, the most likely causes are:

- `SENTRY_AUTH_TOKEN` not set on the build environment.
- `organization` / `project` placeholders still in `app.json`.
- Token scope too narrow — needs `project:releases`.

## 7. Manual fallback (rare)

If the expo plugin entry can't be used (e.g. on a very old Sentry SDK),
sourcemap upload can be wired manually with `sentry-cli` in an EAS build
hook. Add `eas-build-on-success.sh` that runs `sentry-cli sourcemaps
upload …`. Prefer the plugin path — manual upload is fragile and easy to
drift from the actual release id.

## 8. Verifying locally

In dev (with `EXPO_PUBLIC_SENTRY_DSN` set), throw an error from any
component:

```ts
throw new Error("sentry probe");
```

The error should appear in Sentry within seconds. The `<Sentry.ErrorBoundary>`
in `App.tsx` will display the inline fallback while still reporting to
Sentry.

Expected GraphQL error codes (`UNAUTHENTICATED`, `FORBIDDEN`,
`BAD_USER_INPUT`, `NOT_FOUND`, `MUST_CHANGE_PASSWORD`,
`TOO_MANY_REQUESTS`) are filtered out by `beforeSend` in
`src/lib/sentry.ts` — they are normal user flows, not bugs.
