# Architecture

Cross-cutting design notes for the Ingenio monorepo. For app-specific details, see each app's `README.md`.

## Component overview

```mermaid
flowchart LR
  Web[apps/web<br/>React + Vite] -->|GraphQL HTTPS| BE
  Mobile[apps/mobile<br/>Expo + RN] -->|GraphQL HTTPS| BE
  Mobile -->|FCM token register| BE
  Web <-->|Socket.IO WSS| BE
  Mobile <-->|Socket.IO WSS| BE
  BE[apps/backend<br/>Express + Apollo + pg] -->|SQL| DB[(PostgreSQL 16)]
  BE -->|SMTP| Mailpit[(Mailpit / SMTP provider)]
  BE -.->|Phase 2 future| FCM[(Firebase Cloud Messaging)]
  FCM -.->|push| Mobile
```

The backend exposes a single `POST /graphql` endpoint and attaches Socket.IO to the same HTTP server. Both the web and mobile clients use the same GraphQL schema (typed via `graphql-codegen` per-app) and the same Socket.IO namespace. FCM push from the backend is **Phase 2** and not yet implemented; today the backend only stores device tokens.

## Authentication flow

```mermaid
sequenceDiagram
  participant C as Client (web/mobile)
  participant API as Backend (Apollo)
  participant DB as Postgres

  C->>API: mutation login(email, password)
  API->>DB: SELECT user, verify argon2id
  API->>DB: INSERT refresh_tokens (sha256 hash, family_id)
  API-->>C: { accessToken (15m), refreshToken (7d), user }

  C->>API: query me (Authorization: Bearer access)
  API->>API: verifyAccessToken (HS256)
  API->>DB: load fresh user, compare token_version
  API-->>C: { user }

  Note over C,API: ~15m later, access expires
  C->>API: query someProtectedThing
  API-->>C: errors[0].extensions.code = UNAUTHENTICATED

  C->>API: mutation refreshToken(refreshToken)
  API->>DB: SELECT refresh_tokens WHERE token_hash=sha256(rt)
  alt row found and not revoked
    API->>DB: UPDATE old row SET revoked_at=now(), replaced_by_id=newId
    API->>DB: INSERT new refresh_tokens row in same family
    API-->>C: { accessToken, refreshToken (new) }
  else row revoked (reuse detected)
    API->>DB: UPDATE refresh_tokens SET revoked_at=now() WHERE family_id=$1
    API->>DB: UPDATE users SET token_version = token_version + 1
    API-->>C: UNAUTHENTICATED (family destroyed)
  end

  C->>API: replay original query with new access token
  API-->>C: data
```

In both web and mobile clients, the GraphQL fetcher (`apps/web/src/lib/gqlFetcher.ts`, `apps/mobile/src/lib/gqlFetcher.ts`) **serializes concurrent refresh attempts** behind a single in-flight promise so the backend's reuse-detection never sees the same refresh token presented twice from one client.

## Refresh-token rotation and reuse detection

Each refresh token row in `refresh_tokens`:

| Column           | Notes                                                        |
| ---------------- | ------------------------------------------------------------ |
| `id`             | uuid                                                         |
| `user_id`        | FK to `users`                                                |
| `family_id`      | shared across the entire rotation chain                      |
| `token_hash`     | sha256 of the plaintext JWT — never stored in plaintext      |
| `expires_at`     | TTL (`JWT_REFRESH_TTL`)                                      |
| `revoked_at`     | set when rotated, when the user logs out, or on reuse-detect |
| `replaced_by_id` | FK to the row that replaced this one in the rotation chain   |

State diagram for a single row:

```mermaid
flowchart LR
  Active -->|client refreshes| Replaced
  Active -->|user logs out| Revoked
  Replaced -->|client presents this revoked token again| ReuseDetected
  ReuseDetected -->|server revokes entire family| FamilyDead
  FamilyDead -->|users.token_version bumped| AccessTokensInvalidated
```

The `users.token_version` invariant: every access token carries the user's `token_version` at issue time. The Apollo context loader compares the JWT's `tokenVersion` against the DB; mismatches degrade to anonymous. `token_version` is bumped on `changePassword`, `resetPassword`, `logoutAll`, role/permission grants/revocations, and reuse detection. This is how RBAC changes and credential events take effect on the next request without waiting for access-token expiry.

## `mustChangePassword` flow

```mermaid
sequenceDiagram
  participant C as Client
  participant Plugin as mustChangePasswordPlugin
  participant Resolver as Resolver

  C->>Plugin: any operation
  Plugin->>Plugin: ctx.user.mustChangePassword === true ?
  alt yes
    Plugin->>Plugin: top-level field in {me, changePassword, logout, __typename, __schema, __type} ?
    alt yes
      Plugin-->>Resolver: continue
    else no
      Plugin-->>C: GraphQLError code=MUST_CHANGE_PASSWORD
    end
  else no
    Plugin-->>Resolver: continue
  end
```

Source: `apps/backend/src/graphql/plugins/mustChangePassword.ts`. The bootstrap admin starts with this flag set, so an operator's first login always goes through `/change-password`.

## RBAC

Tables (see `apps/backend/migrations/`):

- `roles` — `id`, `name` (unique), `description`.
- `permissions` — `id`, `code` (e.g. `users:read`, `users:invite`, `users:delete`, `roles:read`, `roles:manage`, …), `description`.
- `user_roles` — many-to-many between `users` and `roles`.
- `role_permissions` — many-to-many between `roles` and `permissions`.

Seeded permissions (see `apps/backend/src/seeds/`): the 7 base codes used by the `@auth(requires: […])` directive across the schema.

```mermaid
flowchart LR
  users[(users)] -- user_roles --> roles[(roles)]
  roles -- role_permissions --> permissions[(permissions)]
```

Authorisation is enforced by the schema directive `@auth(requires: [String!])` (see `apps/backend/src/graphql/auth-directive.ts`). The directive transformer attaches a wrapper that:

1. Throws `UNAUTHENTICATED` if `ctx.user` is missing.
2. Throws `FORBIDDEN` if any required permission code is missing from `ctx.user.permissions`.

For imperative checks inside a service or resolver, use `requireAuth(ctx)` and `requirePermission(ctx, "users:read")`.

When a role/permission edge is added or removed, the affected user's `token_version` is bumped so their next refresh re-issues an access token with the new `permissions` claim. This is why role changes "take effect" on the next access-token rotation rather than at exactly that moment — the client's existing access token may carry stale permissions for up to `JWT_ACCESS_TTL` (15m by default).

## State separation in clients

Both clients use the same boundary: TanStack Query owns server data, Zustand owns client/UI/auth state, the auth store is the only thing that crosses the divide.

```mermaid
flowchart TB
  subgraph Server[Backend GraphQL]
    direction LR
    Q[Queries / Mutations]
  end

  subgraph Client
    direction TB
    GQL[gqlFetcher<br/>access-token + refresh rotation]
    TQ[TanStack Query<br/>users, roles, invitations, me ...]
    ZA[Zustand: auth<br/>tokens + cached user]
    ZUI[Zustand: ui / notifications / socket]
    UI[React components]
  end

  Q <--> GQL
  GQL <--> TQ
  GQL --> ZA
  TQ --> UI
  ZA --> UI
  ZUI --> UI
```

Persistence:

- **Web** persists only `accessToken` and `refreshToken` to `localStorage` (`ingenio.auth`). `user` rehydrates via `me` on boot.
- **Mobile** persists `accessToken`, `refreshToken`, and `fcmToken` to `expo-secure-store`. Same rule: `user` is **not** persisted, it rehydrates via `me` so a stale local copy can never grant or deny access.

## Realtime (Socket.IO)

Both clients connect with `auth: { token: accessToken }`. The backend's connection middleware (`apps/backend/src/server.ts`) verifies the JWT and joins the socket to the room `user:<userId>`.

Events the backend emits today:

- `notification:new` — pushes a notification record (web/mobile add it to the in-memory notifications store).
- `user:role-changed` — instructs the client to invalidate `users` and `me` queries so the new permissions are picked up immediately.

## Deployment topology

```mermaid
flowchart LR
  GH[GitHub<br/>main branch] -->|CI workflow| Vercel
  GH -->|deploy-backend.yml| Railway
  GH -->|eas-build.yml manual| EAS[EAS Build]
  Vercel[(Vercel<br/>apps/web)] --> Web[Web users]
  Railway[(Railway<br/>apps/backend)] --> Web
  Railway --> Mobile[Mobile users]
  Railway -->|managed Postgres| RailwayDB[(Postgres)]
  EAS -->|.ipa / .apk| Mobile
  Railway -.->|errors| SentryBE[(Sentry: backend)]
  Vercel -.->|errors| SentryWeb[(Sentry: web)]
  Mobile -.->|errors + sourcemaps| SentryMobile[(Sentry: mobile)]
  Mobile -.->|Phase 2| FCM[(Firebase Cloud Messaging)]
```

- **Web** → Vercel (autopublish from `main`, project root `apps/web`).
- **Backend** → Railway (`deploy-backend.yml` runs prod migrations then `railway up`).
- **Postgres** → Railway managed add-on (or any managed Postgres 16; pgcrypto + citext required).
- **Sentry** → SaaS, three projects (backend / web / mobile) with separate DSNs.
- **Firebase** → SaaS, used today only as the FCM token issuer for mobile. Phase 2 will add Firebase Admin in the backend.
- **Mobile binaries** → EAS Build (`eas-build.yml`, manual `workflow_dispatch`).

## Threat-model notes

- All GraphQL inputs are validated through Zod, so malformed payloads return `BAD_USER_INPUT` instead of crashing resolvers.
- All SQL goes through `$N` parameters in `pg`. No string interpolation in queries.
- Passwords stored as argon2id with `ARGON2_MEMORY_COST` from env (default `19456`).
- Refresh tokens stored only as sha256 hashes — losing the DB does not leak usable refresh tokens.
- `requestPasswordReset` always returns `true` to prevent email enumeration.
- Login throttle: 5 / 15 min per IP+email. Password-reset throttle: 3 / hour per email (silent). Global GraphQL throttle: 100 / min.
- Helmet, strict CORS allow-list, Apollo Sandbox + introspection disabled in production.
