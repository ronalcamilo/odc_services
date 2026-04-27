# Ingenio Monorepo

Ingenio monorepo: GraphQL backend + React web + Expo mobile, with auth, RBAC, push, and CI/CD.

## Stack overview

- **Monorepo tooling:** pnpm workspaces (9.15.0) + Turborepo. `node-linker=hoisted` (Expo/Metro requirement).
- **Backend (`apps/backend`):** Node 20 ESM, Express, Apollo Server v4 (GraphQL), Socket.IO, PostgreSQL via `pg` (no ORM), `node-pg-migrate` for schema, argon2id passwords, JWT (HS256) with rotating sha256-hashed refresh tokens, Zod input validation, Pino logger, Helmet + strict CORS + `express-rate-limit`, Sentry SDK.
- **Web (`apps/web`):** React 18, Vite 5, TypeScript, Tailwind CSS + shadcn/ui, Zustand (client state), TanStack Query (server cache), GraphQL Codegen (typed react-query hooks), React Router v6, Socket.IO client, Sentry React SDK + `Sentry.ErrorBoundary`, Playwright E2E.
- **Mobile (`apps/mobile`):** Expo SDK 51, React Native 0.74, TypeScript, React Navigation v6, Zustand + `expo-secure-store`, TanStack Query, GraphQL Codegen, `socket.io-client`, FCM via `@react-native-firebase/messaging` (lazy-loaded — full features require an EAS dev build), Sentry React Native SDK + Expo plugin.
- **Shared (`packages/`):** `tsconfig`, `eslint-config`, `shared-types`.
- **Local services:** Postgres 16, Mailpit (SMTP dev), Adminer (`docker-compose.yml`).

## Layout

```
apps/
  backend/   # Express + Apollo + Socket.IO + pg
  web/       # Vite + React
  mobile/    # Expo
packages/
  tsconfig/        # shared tsconfig presets
  eslint-config/   # shared ESLint + Prettier
  shared-types/    # cross-app TS types
docs/
  architecture.md
  runbook.md
  graphql-examples.md
.github/
  workflows/   # ci.yml, deploy-backend.yml, deploy-web.yml, eas-build.yml
  actions/     # composite setup action
```

## Prerequisites

- Node `>=20` (see `.nvmrc`)
- pnpm 9.15.0 (`corepack enable && corepack prepare pnpm@9.15.0 --activate`)
- Docker + Docker Compose (Postgres, Mailpit, Adminer)
- Optional: Xcode 15+ (iOS), Android Studio (Android emulator), an Expo / EAS account, a Sentry account (3 projects: backend / web / mobile)

## Quick start (dev)

```bash
pnpm install
docker compose up -d                       # postgres
docker compose --profile tools up -d       # adminer + mailpit
cp apps/backend/.env.example apps/backend/.env
cp apps/web/.env.example apps/web/.env
cp apps/mobile/.env.example apps/mobile/.env
pnpm --filter @app/backend db:migrate
pnpm --filter @app/backend db:seed
pnpm dev
```

Then open <http://localhost:5173> and sign in as **`admin@ingenio.local`** / **`ChangeMe123!`**. The bootstrap admin starts with `mustChangePassword=true`, so you will be redirected to `/change-password`.

Useful local URLs: GraphQL (Apollo Sandbox in dev) at <http://localhost:4000/graphql>, Mailpit at <http://localhost:8025>, Adminer at <http://localhost:8080>.

## Per-app docs

- `apps/backend/README.md` — auth model, modules, env vars.
- `apps/web/README.md` — auth flow, refresh-token rotation, MSW test setup.
- `apps/mobile/README.md` — Expo / EAS, deep links, FCM, Sentry plugin.
- `apps/mobile/FIREBASE_SETUP.md`, `apps/mobile/SENTRY_SETUP.md` — step-by-step setup.

Deeper, cross-cutting documentation lives under `docs/`:

- [`docs/architecture.md`](docs/architecture.md) — diagrams (component overview, auth flow, RBAC, deployment topology).
- [`docs/runbook.md`](docs/runbook.md) — operational scenarios with step-by-step responses.
- [`docs/graphql-examples.md`](docs/graphql-examples.md) — copy-paste GraphQL operations with variables and error codes.

## Architecture

Three apps, one GraphQL surface. The backend exposes a single `POST /graphql` endpoint plus a Socket.IO server on the same HTTP port. Auth is JWT access (15m) + sha256-hashed rotating refresh (7d) with **reuse detection** that revokes the entire family on token reuse. RBAC is enforced via a `@auth(requires: [String!])` schema directive plus a `mustChangePassword` Apollo plugin gate. See [`docs/architecture.md`](docs/architecture.md) for diagrams.

## Runbook

On-call scenarios — DB outage, JWT secret rotation, FCM rate-limit, mass logout, migration failure mid-deploy, admin lockout — are in [`docs/runbook.md`](docs/runbook.md).

## GraphQL examples

Login, refresh, RBAC management, invitations, password reset, device tokens — with request, variables, response, and error codes — see [`docs/graphql-examples.md`](docs/graphql-examples.md).

## CI/CD

Three workflows in `.github/workflows/`:

| Workflow             | Trigger                           | What it does                                                                                                      |
| -------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `ci.yml`             | push / PR to `main`               | 7 jobs: lint, typecheck, test-backend (Postgres service), test-web, test-mobile, e2e-web (Playwright), build      |
| `deploy-backend.yml` | `workflow_run` after CI on `main` | Runs `node-pg-migrate up` against `PROD_DATABASE_URL`, then `railway up --service $RAILWAY_SERVICE_NAME --detach` |
| `eas-build.yml`      | `workflow_dispatch`               | Manual EAS build (choose platform `ios`/`android`/`all` and profile `development`/`preview`/`production`)         |

Web autopublishes from `main` via Vercel — no workflow needed.

**Required GitHub Secrets:**

- `PROD_DATABASE_URL` — production Postgres URL for migrations.
- `RAILWAY_TOKEN`, `RAILWAY_SERVICE_NAME` — backend deploy. Optional: `RAILWAY_PROJECT_ID`.
- `EXPO_TOKEN` — EAS Build authentication.
- Optional: `TURBO_TOKEN`, `TURBO_TEAM` — Turborepo remote cache.

Sentry DSNs are **per-platform env vars**, not GitHub Secrets: backend `SENTRY_DSN`, web `VITE_SENTRY_DSN`, mobile `EXPO_PUBLIC_SENTRY_DSN`.

## Deploy

- **Backend → Railway.** `deploy-backend.yml` runs migrations then `railway up`. The Railway service must have these env vars set: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL`, `SMTP_HOST`/`SMTP_PORT`/`SMTP_SECURE`/`SMTP_USER`/`SMTP_PASS`/`SMTP_FROM`, `APP_WEB_URL`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`, `CORS_ORIGINS` (comma-separated), `SENTRY_DSN`, `TRUST_PROXY` (set to the value Railway recommends so `express-rate-limit` reads the real client IP).
- **Web → Vercel.** Project root `apps/web`. Build command `pnpm --filter @app/web build`. Env vars: `VITE_GRAPHQL_URL`, `VITE_WS_URL`, `VITE_SENTRY_DSN`, `VITE_SENTRY_ENVIRONMENT`. Vercel autopublishes on push to `main`.
- **Mobile → EAS Build.** Trigger `eas-build.yml` from the Actions tab. Profiles defined in `apps/mobile/eas.json` (`development`, `preview`, `production`). Sourcemaps upload to Sentry during the build via the `@sentry/react-native/expo` plugin and the `SENTRY_AUTH_TOKEN` EAS secret.

## Conventions

- **Commits:** Conventional Commits (commitlint enforced). Examples: `feat(web): add login`, `fix(backend): handle null user`, `chore: bootstrap monorepo`.
- **Hooks:** Husky runs `lint-staged` on `pre-commit` and `commitlint` on `commit-msg`.
- **SQL:** Every query uses `$N` parameters — never string interpolation. (`grep -RE "\\$\\{[^}]*\\}.*query|query\\(.*\\+" apps/backend/src/modules` should be empty.)
- **Resolvers:** Every input goes through Zod; failures emit `BAD_USER_INPUT`.

## Production readiness checklist

### Secrets and secret hygiene

- [ ] All `JWT_*` secrets are unique per environment, ≥32 chars, never committed.
- [ ] `ADMIN_BOOTSTRAP_PASSWORD` rotated after first login (admin starts with `mustChangePassword=true`, but the env value itself should still be rotated).
- [ ] `SENTRY_DSN` set in production for backend, web, and mobile (3 separate Sentry projects).
- [ ] `SMTP_*` configured with a real provider in prod (Mailpit is dev only).
- [ ] `CORS_ORIGINS` set to actual production origins (comma-separated; not `localhost`).

### Database

- [ ] Backups enabled on production Postgres (Railway add-on or external).
- [ ] `pgcrypto` and `citext` extensions installed in the target database **before** running migrations. Migration `1700000001_extensions.cjs` only verifies their presence (it does not `CREATE EXTENSION`, so the deploy role does not need superuser). Install once: `CREATE EXTENSION IF NOT EXISTS citext; CREATE EXTENSION IF NOT EXISTS pgcrypto;`
- [ ] Migration strategy documented: `db:migrate` runs **before** the new pods serve traffic (the deploy workflow handles this; preserve the order).
- [ ] Connection pool size sized for replica count (default `pg.Pool` is per-process; tune if you scale horizontally).

### Rate limiting

- [ ] If running multi-replica, replace the in-memory throttle (`apps/backend/src/lib/throttle.ts`) and `express-rate-limit` store with Redis (`rate-limit-redis`). The current implementation is single-replica only.
- [ ] `TRUST_PROXY` set correctly for the hosting provider's edge (so the rate limiter reads the real client IP, not the load balancer).

### Observability

- [ ] Sentry receiving errors from each app — verify with one `Sentry.captureMessage("hello")` per platform after deploy.
- [ ] Pino redact list verified — sensitive fields (`password`, `accessToken`, `refreshToken`, `Authorization`) do not appear in production logs (test: `apps/backend/tests/integration/hardening.test.ts`).
- [ ] Apollo Sentry plugin filtering expected error codes (`UNAUTHENTICATED`, `FORBIDDEN`, `BAD_USER_INPUT`, `NOT_FOUND`, `MUST_CHANGE_PASSWORD`, `TOO_MANY_REQUESTS`).

### CI/CD

- [ ] CI green on `main` with all 7 jobs (lint, typecheck, test-backend, test-web, test-mobile, e2e-web, build).
- [ ] Vercel project linked to the repo with `apps/web` as the project root.
- [ ] Railway service `backend` configured with all required env vars (see "Deploy" above).
- [ ] Branch protection on `main` requires CI to pass before merge.

### Mobile / FCM

- [ ] Firebase project created. Service account key stored as `FIREBASE_SERVICE_ACCOUNT_JSON` (base64-encoded JSON) in backend env. Without it `notificationsService` runs as a no-op for FCM (socket-only delivery still works).
- [ ] `GoogleService-Info.plist` (iOS) and `google-services.json` (Android) placed in `apps/mobile/` per `apps/mobile/FIREBASE_SETUP.md`.
- [ ] EAS dev build installed on at least one test device (Expo Go does **not** include FCM).
- [ ] `EXPO_TOKEN` secret set in GitHub Actions.
- [ ] `SENTRY_AUTH_TOKEN` set as an EAS project secret for sourcemap upload (`eas secret:create --scope project --name SENTRY_AUTH_TOKEN`).

### Security

- [ ] CSP `<meta>` in `apps/web/index.html` updated: `connect-src` must point at the production backend host and the production Sentry ingest domain (current value is hard-coded for `localhost`).
- [ ] HTTPS-only cookies if cookies are introduced later (today the app is JWT-bearer only, no cookies).
- [ ] Production introspection disabled (handled automatically when `NODE_ENV=production` — see `apps/backend/src/server.ts`).
- [ ] Production Apollo Sandbox landing page disabled (handled by `ApolloServerPluginLandingPageDisabled` in production).
- [ ] Helmet enabled with `contentSecurityPolicy: true` and `crossOriginEmbedderPolicy: true` in production (default behaviour).

### Backups and recovery

- [ ] Database snapshot tested — restore at least one backup to a scratch instance before going live.
- [ ] Sentry retention policy understood and aligned with regulatory needs.
- [ ] Runbook reviewed by whoever is on-call (see [`docs/runbook.md`](docs/runbook.md)).

### Known limitations / out of scope

- [ ] Backend Phase 2 push fan-out (`notificationsService.sendToUser` / `sendToRole`) is implemented and wired into `acceptInvitation` (welcome) and role assign/revoke. The `sendTestNotification` admin mutation is gated by the `notifications:test` permission (granted to `ADMIN` in the seed).
- [ ] Mobile Detox / Maestro E2E is **not** implemented (web has Playwright; mobile has unit tests only).
- [ ] Multi-replica deployment requires Redis-backed rate limit and throttle (current implementation is in-memory per process).
- [ ] The `useMe` test suite in `apps/web` is currently `describe.skip` — see "Known issues" in `apps/web/README.md`.
- [ ] Email links use `APP_WEB_URL` and open the **web** app. Deep-linking from emails directly into mobile (`appmobile://`) is not yet wired.
