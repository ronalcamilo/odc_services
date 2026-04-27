# @app/web

Web application built with Vite + React 18 + TypeScript + Tailwind CSS.

## Run

```bash
pnpm --filter @app/web dev
```

The dev server starts on port **5173**.

## Other scripts

```bash
pnpm --filter @app/web build      # type-check and build for production
pnpm --filter @app/web preview    # preview the production build
pnpm --filter @app/web lint       # run eslint
pnpm --filter @app/web typecheck  # run tsc --noEmit
pnpm --filter @app/web test       # run Vitest (jsdom)
```

## Environment variables

Copy `.env.example` to `.env` and adjust values as needed.

| Variable                         | Description                          | Default                         |
| -------------------------------- | ------------------------------------ | ------------------------------- |
| `VITE_GRAPHQL_URL`               | GraphQL HTTP endpoint                | `http://localhost:4000/graphql` |
| `VITE_WS_URL`                    | GraphQL/WebSocket endpoint           | `ws://localhost:4000`           |
| `VITE_SENTRY_DSN`                | Sentry DSN (empty disables Sentry)   | _(empty)_                       |
| `VITE_SENTRY_ENVIRONMENT`        | Sentry environment label             | `development`                   |
| `VITE_SENTRY_TRACES_SAMPLE_RATE` | Performance trace sample rate (0..1) | `0.1`                           |

## Phase 3 — GraphQL codegen

Operations live in `src/graphql/operations/*.graphql`. Generated hooks/types
land in `src/graphql/__generated__.ts`.

```bash
pnpm --filter @app/web gen          # one-off (requires backend running on VITE_GRAPHQL_URL)
pnpm --filter @app/web gen:watch    # watch mode
```

The codegen introspects the live backend schema, so the backend must be
running (default `http://localhost:4000/graphql`) before running `pnpm gen`.

## Phase 3 — Frontend overview

### Auth flow

The web app uses an access-token / refresh-token pair issued by the backend
`Login` mutation. Tokens persist to `localStorage` under the key
`ingenio.auth` (only the two tokens are persisted — never the user object).

On boot:

1. The auth store rehydrates tokens from `localStorage`.
2. `useMe()` runs whenever an `accessToken` is present and writes the `User`
   into the auth store.
3. Routes guarded by `RequireAuth` redirect to `/login` if the access token
   is missing.

### Refresh-token rotation

`src/lib/gqlFetcher.ts` wraps every generated GraphQL operation:

- A request that fails with GraphQL error code `UNAUTHENTICATED` (or HTTP
  401 from `graphql-request`) triggers a single in-flight refresh.
- Concurrent failing requests **share** the same refresh promise so the
  backend only sees one refresh call per burst.
- On refresh success, new tokens are written back into the auth store and
  the original request is replayed exactly once.
- On refresh failure, the auth store is cleared, `queryClient.clear()`
  invalidates every cached query, and the original error propagates so the
  router can redirect to `/login`.

### Must-change-password handling

After login (and on every `Me` refresh), if `user.mustChangePassword === true`
the app redirects to `/change-password`. Successful `ChangePassword` clears
the flag in the auth store via `setMustChangePassword(false)`.

### Generated hooks

`graphql-codegen` produces React-Query hooks (`useFooQuery`,
`useFooMutation`) for every operation in `src/graphql/operations`. Each
hook calls `gqlFetcher` under the hood, which means refresh-token rotation
and auth headers are applied uniformly across every request.

### State separation

| Concern         | Tool                      | Where                                          |
| --------------- | ------------------------- | ---------------------------------------------- |
| Server cache    | `@tanstack/react-query`   | `src/lib/queryClient.ts`, all generated hooks  |
| Client/UI state | `zustand`                 | `src/stores/{auth,ui,notifications,socket}.ts` |
| Form state      | `react-hook-form` + `zod` | per-route forms                                |
| Realtime        | `socket.io-client`        | `src/lib/socket.ts`, `src/stores/socket.ts`    |

Rule of thumb: anything fetched from the backend lives in TanStack Query;
anything authored in the browser lives in Zustand. The auth store is the
only state that crosses the divide — it caches the current user for synchronous
access (e.g. `hasPermission`).

### Theme & design tokens

- Tailwind v3 with CSS-variable-driven colour tokens (see
  `tailwind.config.ts` and `src/index.css`). Tokens follow the shadcn/ui
  convention (`--background`, `--foreground`, `--primary`, etc.).
- Light/dark themes are toggled by adding/removing the `dark` class on
  `<html>`; the active theme is persisted in the UI store.
- Components are built on Radix primitives + class-variance-authority for
  variant composition (`src/components/ui/*`).

## Manual testing checklist

1. **Backend up.** Start the API and run the seed:
   ```bash
   pnpm --filter @app/api dev
   pnpm --filter @app/api seed   # creates the admin user
   ```
2. **Start the web app:**
   ```bash
   pnpm --filter @app/web dev
   ```
   Open http://localhost:5173.
3. **Login** as `admin@ingenio.local` / `ChangeMe123!`.
4. **Forced password change.** The seeded admin has `mustChangePassword=true`,
   so you should be redirected to `/change-password`. Set a new password (or
   re-use the same one if the API allows it).
5. **Logout** from the user menu, then **log back in** with the new password
   to confirm tokens rotate cleanly.
6. **Invitations.** From the Users page, invite a new user. Open the invite
   link in a private tab and complete `/accept-invitation`.
7. **Roles & permissions.** Visit the Roles page; assign/revoke a permission
   to verify the editor and confirm the change persists after a reload.
8. **Refresh-token rotation.** Wait until the access token expires (or
   shorten the TTL on the API for testing) and trigger a query — the network
   tab should show a single `Gqlfetcher_RefreshToken` call followed by a
   replay of the original operation.

## Tests

```bash
pnpm --filter @app/web test
```

Vitest runs in `jsdom` with a single fork (see `vitest.config.ts`). All
network calls are mocked through MSW (`msw/node`), wired up in
`src/tests/setup.ts` via a `beforeAll/afterEach/afterAll` lifecycle so each
test gets a clean handler set.

Test suites:

| Suite                                    | What it covers                                                                                                                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/tests/stores/auth.test.ts`          | Auth store reducers, persistence partialization (only tokens reach `localStorage`).                                                                                          |
| `src/tests/stores/notifications.test.ts` | Notifications store add/markRead/markAllRead/clear and 100-item cap.                                                                                                         |
| `src/tests/stores/ui.test.ts`            | UI store theme/sidebar reducers.                                                                                                                                             |
| `src/tests/lib/gqlFetcher.test.ts`       | Happy-path query, refresh-on-`UNAUTHENTICATED` retry, **single-refresh serialization** for 5 concurrent failures, and refresh-failure clearing the auth store + query cache. |
| `src/tests/lib/permissions.test.ts`      | `hasPermission` (no user / present / missing / empty) and `useHasPermission` rendered through `renderHook`.                                                                  |
| `src/tests/hooks/useMe.test.tsx`         | `useMe` enables the `me` query when an access token is present and writes the result into the auth store; verified with MSW.                                                  |

### MSW setup

`src/tests/msw/server.ts` exports a shared `setupServer()` instance plus a
small `withHandlers(...)` helper. Per-test handlers are layered with
`server.use(...)` and reset automatically in `afterEach`. The shared server
listens with `onUnhandledRequest: "error"` so any accidental real-network
call breaks the test loudly.

## Phase 5 — Hardening

- **Sentry SDK** wired in `src/lib/sentry.ts` and initialised from
  `src/main.tsx` before the React tree mounts. Set `VITE_SENTRY_DSN` to
  enable; with no DSN the init is a no-op (development default).
  Expected GraphQL error codes (`UNAUTHENTICATED`, `FORBIDDEN`,
  `BAD_USER_INPUT`, `NOT_FOUND`, `MUST_CHANGE_PASSWORD`,
  `TOO_MANY_REQUESTS`) are filtered in `beforeSend` so they never reach
  Sentry. Browser tracing is enabled; Replay is intentionally off and
  must be opted into by editing `sentry.ts`.
- **Root `Sentry.ErrorBoundary`** wraps the provider tree in
  `src/main.tsx` with a minimal fallback. Build sourcemaps are emitted
  (`build.sourcemap = true`) so future Sentry source-map uploads can
  symbolicate stack traces.
- **Console / debugger stripping in production builds.** `vite.config.ts`
  uses esbuild's `pure` for `console.log`, `console.debug`, `console.info`
  and `drop` for `debugger` only when `mode === "production"`.
  `console.error` and `console.warn` are intentionally preserved for
  explicit error logging in production. Verify with:
  ```bash
  pnpm --filter @app/web build
  grep -RE 'console\.log|console\.debug' apps/web/dist/assets/*.js
  ```
- **CSP meta tag** in `apps/web/index.html`. **MUST update `connect-src`
  for the production backend host** (and any production Sentry ingest
  domain) when deploying — current value is hard-coded for `localhost`
  and the public Sentry ingest. `style-src 'unsafe-inline'` is the
  pragmatic choice required by Radix/shadcn inline animation styles;
  removing it would require migrating those primitives to a nonce-based
  flow.

See also: [docs/architecture.md](../../docs/architecture.md).
