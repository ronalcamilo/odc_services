# @app/backend

Backend service: Express + Apollo GraphQL + Socket.IO + Postgres (pg).

## Run (dev)

From the repo root:

```bash
pnpm --filter @app/backend dev
```

Build and start (production):

```bash
pnpm --filter @app/backend build
pnpm --filter @app/backend start
```

## Endpoints

- `POST /graphql` — Apollo GraphQL endpoint (also serves the landing page on GET).
- WebSocket at root (`ws://localhost:<PORT>/`) — Socket.IO server attached to the same HTTP server. No event handlers wired yet beyond a connection log.

## Environment

Copy `.env.example` to `.env` and fill in values. Required keys include:

- `NODE_ENV` — `development` | `test` | `production` (default `development`)
- `PORT` — HTTP port (default `4000`)
- `DATABASE_URL` — Postgres connection string (required)
- `DATABASE_URL_TEST` — Postgres connection string for the test DB
- `CORS_ORIGIN` — allowed CORS origin (default `http://localhost:5173`)
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` — HS256 signing secrets (min 16 chars)
- `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL` — e.g. `15m`, `7d`
- `ARGON2_MEMORY_COST` — argon2id memory cost (default `19456`)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — outbound mail config
- `APP_WEB_URL` — public URL for links sent in emails
- `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` — bootstrap admin (used by seeds)
- `LOG_LEVEL` — `fatal` | `error` | `warn` | `info` | `debug` | `trace` (default `info`)

Phase 1 (not yet used): `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.

## Local services (docker compose)

From the repo root:

```bash
docker compose up -d                       # postgres only
docker compose --profile tools up -d       # adminer + mailpit
```

- Adminer: <http://localhost:8080>
- Mailpit (SMTP `1025`, Web UI): <http://localhost:8025>

## Scripts

- `dev` — `tsx watch src/index.ts`
- `build` — `tsc -p tsconfig.json`
- `start` — `node dist/index.js`
- `lint` — `eslint . --ext .ts`
- `typecheck` — `tsc --noEmit`
- `test` — `vitest run`
- `test:watch` — `vitest`
- `db:migrate` — apply pending migrations to `DATABASE_URL`
- `db:rollback` — revert the last migration
- `db:create` — scaffold a new migration file
- `db:migrate:test` — apply migrations to `DATABASE_URL_TEST`
- `db:seed` — run `src/seeds/index.ts`
- `clean` — remove `dist/`

## Phase 1 — Auth + RBAC

Single GraphQL surface at `POST /graphql`. JWT in `Authorization: Bearer <accessToken>`.

### First-time setup

```bash
docker compose up -d
pnpm --filter @app/backend db:migrate
pnpm --filter @app/backend db:seed
pnpm --filter @app/backend dev
```

The seed creates roles `ADMIN` / `USER`, the 7 base permissions, and a bootstrap
admin user (`ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD`) with
`mustChangePassword=true`.

### Architecture

Each module lives under `src/modules/<name>/` and exposes:

- `*.types.ts` — TS row/DTO types
- `*.repository.ts` — parameterized SQL only (no string interpolation)
- `*.service.ts` — business logic; uses `withTransaction` for multi-statement flows
- `*.graphql.ts` — typeDefs string
- `*.resolver.ts` — Apollo resolvers + Zod input validation
- `index.ts` — re-exports `typeDefs` and `resolvers` for `src/graphql/schema.ts`

Modules:

| Module           | Mutations / Queries                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `auth`           | `login`, `refreshToken`, `logout`, `logoutAll`, `changePassword`, `me`                                                                                                   |
| `users`          | `users`, `user`, `updateUser`, `deactivateUser`                                                                                                                          |
| `roles`          | `roles`, `role`, `permissions`, `createRole`, `updateRole`, `deleteRole`, `assignRoleToUser`, `revokeRoleFromUser`, `assignPermissionToRole`, `revokePermissionFromRole` |
| `invitations`    | `pendingInvitations`, `inviteUser`, `acceptInvitation`                                                                                                                   |
| `password-reset` | `requestPasswordReset`, `resetPassword`                                                                                                                                  |

Authorization uses the `@auth(requires: [String!])` directive on field
definitions. The transformer in `src/graphql/auth-directive.ts` enforces
`UNAUTHENTICATED` (no user) and `FORBIDDEN` (missing permission codes). For
imperative checks inside resolvers/services, use `requireAuth(ctx)` and
`requirePermission(ctx, "users:read", ...)`.

### Token model

- **Access token**: HS256 JWT, `JWT_ACCESS_TTL` (default `15m`). Carries
  `userId`, `permissions`, `mustChangePassword`, `tokenVersion`.
- **Refresh token**: HS256 JWT, `JWT_REFRESH_TTL` (default `7d`). Sha256-hashed
  and stored as a `refresh_tokens` row with a `family_id`. Each
  `refreshToken` mutation rotates the token (new row, old marked
  `revoked_at` + `replaced_by_id`). **Reuse detection**: presenting an already
  revoked refresh token revokes the entire family and bumps the user's
  `token_version`, invalidating every outstanding access token.
- **`tokenVersion`**: bumped on `changePassword`, `resetPassword`, role/permission
  changes, and `logoutAll`. The context loader compares the JWT's
  `tokenVersion` against the DB and treats mismatches as anonymous.

### `mustChangePassword`

`mustChangePasswordPlugin` (Apollo plugin) blocks every operation except
`me`, `changePassword`, `logout`, and introspection while
`user.mustChangePassword` is `true`. The bootstrap admin starts with this
flag set.

### Example queries

```graphql
mutation Login($input: LoginInput!) {
  login(input: $input) {
    tokens {
      accessToken
      refreshToken
    }
    user {
      id
      email
      roles
      permissions
      mustChangePassword
    }
  }
}

mutation ChangePassword($input: ChangePasswordInput!) {
  changePassword(input: $input)
}

mutation InviteUser($input: InviteUserInput!) {
  inviteUser(input: $input) {
    id
    email
    expiresAt
    roleName
  }
}

mutation AcceptInvitation($input: AcceptInvitationInput!) {
  acceptInvitation(input: $input) {
    tokens {
      accessToken
      refreshToken
    }
    user {
      id
      email
      roles
    }
  }
}

mutation RequestReset($email: String!) {
  requestPasswordReset(email: $email)
}
mutation ResetPassword($token: String!, $newPassword: String!) {
  resetPassword(token: $token, newPassword: $newPassword)
}
```

### Tests

```bash
pnpm --filter @app/backend test
```

Vitest runs the schema smoke test plus integration tests against the live
database. Integration suites auto-skip when the DB is unreachable.

To run integration tests against an ephemeral DB, point `DATABASE_URL_TEST`
at a separate database and `pnpm --filter @app/backend db:migrate:test`
before `pnpm test`.

### Security invariants

- Every SQL query uses `$N` parameters — `grep -RE "\\$\\{[^}]*\\}.*query|query\\(.*\\+" src/modules` should be empty.
- All resolver inputs go through Zod; failures emit `BAD_USER_INPUT`.
- Passwords hashed with argon2id (`ARGON2_MEMORY_COST` from env).
- Refresh tokens stored only as `sha256` hashes, never plaintext.
- `requestPasswordReset` always returns `true` to avoid email enumeration.

See also: [docs/runbook.md](../../docs/runbook.md), [docs/graphql-examples.md](../../docs/graphql-examples.md).
