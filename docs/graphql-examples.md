# GraphQL examples

Copy-paste operations for the Ingenio backend (`POST /graphql`). All operations require `Content-Type: application/json`. Authenticated operations require `Authorization: Bearer <accessToken>`.

> **Common error codes** (`errors[0].extensions.code`):
>
> - `UNAUTHENTICATED` — missing or invalid access token (HTTP 401).
> - `FORBIDDEN` — authenticated but missing a required permission (HTTP 403).
> - `BAD_USER_INPUT` — Zod validation failed (HTTP 400). `extensions.details` is the flattened Zod error.
> - `NOT_FOUND` — referenced row does not exist (HTTP 404).
> - `MUST_CHANGE_PASSWORD` — operation blocked until the user changes their password (HTTP 403). Only `me`, `changePassword`, `logout`, and introspection bypass this gate.
> - `TOO_MANY_REQUESTS` — rate-limit / login-throttle / password-reset-throttle (HTTP 429).

---

## Auth

### Login

Required: none. Throttled: 5 / 15 min per IP+email.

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
      firstName
      lastName
      status
      mustChangePassword
      roles
      permissions
    }
  }
}
```

```json
{
  "input": {
    "email": "admin@ingenio.local",
    "password": "ChangeMe123!"
  }
}
```

Response shape:

```json
{
  "data": {
    "login": {
      "tokens": { "accessToken": "eyJhbGciOi...", "refreshToken": "eyJhbGciOi..." },
      "user": {
        "id": "...",
        "email": "admin@ingenio.local",
        "mustChangePassword": true,
        "roles": ["ADMIN"],
        "permissions": ["users:read", "users:invite", "..."]
      }
    }
  }
}
```

Errors: `BAD_USER_INPUT` (malformed email), `UNAUTHENTICATED` (wrong password), `TOO_MANY_REQUESTS`.

### Refresh tokens

Required: none (the refresh token itself is the credential).

```graphql
mutation RefreshToken($refreshToken: String!) {
  refreshToken(refreshToken: $refreshToken) {
    accessToken
    refreshToken
  }
}
```

```json
{ "refreshToken": "eyJhbGciOi..." }
```

Errors: `UNAUTHENTICATED` (token expired, signature invalid, already revoked, **or reuse detected** — note that reuse-detection silently revokes the entire family).

### Me

Required: any authenticated user.

```graphql
query Me {
  me {
    id
    email
    firstName
    lastName
    status
    mustChangePassword
    roles
    permissions
  }
}
```

No variables.

Errors: `UNAUTHENTICATED`.

### Logout (single device)

Required: authenticated.

```graphql
mutation Logout($refreshToken: String!) {
  logout(refreshToken: $refreshToken)
}
```

```json
{ "refreshToken": "eyJhbGciOi..." }
```

Returns `Boolean!` (`true`). Revokes only the presented refresh token.

### Logout all devices

Required: authenticated.

```graphql
mutation LogoutAll {
  logoutAll
}
```

Returns `true`. Bumps `token_version` and revokes all refresh-token rows for the user — every other session is logged out within `JWT_ACCESS_TTL`.

### Change password

Required: authenticated. Bypasses `mustChangePassword` gate.

```graphql
mutation ChangePassword($input: ChangePasswordInput!) {
  changePassword(input: $input)
}
```

```json
{
  "input": {
    "currentPassword": "ChangeMe123!",
    "newPassword": "ANewStrongP4ssw0rd!"
  }
}
```

Returns `true`. Side effects: clears `mustChangePassword`, bumps `token_version`, revokes all refresh tokens (the client should immediately re-login or refresh). Errors: `UNAUTHENTICATED`, `BAD_USER_INPUT`.

---

## Users

### List users with filter and pagination

Required: `users:read`.

```graphql
query Users($filter: UsersFilter, $page: Int, $limit: Int) {
  users(filter: $filter, page: $page, limit: $limit) {
    total
    page
    limit
    items {
      id
      email
      firstName
      lastName
      status
      roles
      createdAt
    }
  }
}
```

```json
{
  "filter": { "search": "alice", "role": "ADMIN", "status": "active" },
  "page": 1,
  "limit": 20
}
```

Errors: `UNAUTHENTICATED`, `FORBIDDEN`.

### Single user

Required: `users:read`.

```graphql
query User($id: ID!) {
  user(id: $id) {
    id
    email
    firstName
    lastName
    status
    roles
    permissions
  }
}
```

```json
{ "id": "00000000-0000-0000-0000-000000000001" }
```

Errors: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`.

### Update user

Required: authenticated (any user can update their own profile fields exposed by the input).

```graphql
mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
  updateUser(id: $id, input: $input) {
    id
    firstName
    lastName
  }
}
```

```json
{ "id": "...", "input": { "firstName": "Alice", "lastName": "Liddell" } }
```

Errors: `UNAUTHENTICATED`, `BAD_USER_INPUT`, `NOT_FOUND`.

### Deactivate user

Required: `users:delete`.

```graphql
mutation DeactivateUser($id: ID!) {
  deactivateUser(id: $id)
}
```

```json
{ "id": "..." }
```

Returns `true`. Errors: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`.

---

## Invitations

### Invite user (admin)

Required: `users:invite`.

```graphql
mutation InviteUser($input: InviteUserInput!) {
  inviteUser(input: $input) {
    id
    email
    expiresAt
    roleName
    invitedByEmail
  }
}
```

```json
{ "input": { "email": "newuser@example.com", "roleId": "<role uuid>" } }
```

Side effects: creates a row in `invitations` with a 7-day expiry, sends an email with an `APP_WEB_URL`-rooted accept link.

Errors: `UNAUTHENTICATED`, `FORBIDDEN`, `BAD_USER_INPUT` (already invited / already a user / unknown role).

### Accept invitation (public)

Required: none. Token comes from the invitation email.

```graphql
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
      mustChangePassword
    }
  }
}
```

```json
{
  "input": {
    "token": "<invitation token from email>",
    "password": "ANewStrongP4ssw0rd!",
    "firstName": "Alice",
    "lastName": "Liddell"
  }
}
```

Returns an `AuthPayload` — accepting an invitation auto-issues a session.

Errors: `BAD_USER_INPUT` (token invalid, expired, already used).

### Pending invitations (admin)

Required: `users:read`.

```graphql
query PendingInvitations {
  pendingInvitations {
    id
    email
    expiresAt
    roleName
    invitedByEmail
    createdAt
  }
}
```

Errors: `UNAUTHENTICATED`, `FORBIDDEN`.

---

## Password reset

### Request reset (public)

Required: none. Throttled: 3 / hour per email (silent — no error returned).

```graphql
mutation RequestPasswordReset($email: String!) {
  requestPasswordReset(email: $email)
}
```

```json
{ "email": "user@example.com" }
```

Always returns `true`, regardless of whether the email exists. This is intentional — it prevents email enumeration. Internally: if the user exists, the backend stores a hashed reset token in `password_reset_tokens` (24h TTL) and emails the link.

### Reset password (public)

Required: none.

```graphql
mutation ResetPassword($token: String!, $newPassword: String!) {
  resetPassword(token: $token, newPassword: $newPassword)
}
```

```json
{ "token": "<token from email>", "newPassword": "ANewStrongP4ssw0rd!" }
```

Side effects on success: marks the token used, sets the new password hash, bumps `token_version`, revokes all refresh tokens, clears `mustChangePassword`.

Errors: `BAD_USER_INPUT` (token invalid / expired / already used).

---

## Roles and permissions

All role/permission operations bump `token_version` for affected users so changes propagate on the next refresh.

### List roles

Required: `roles:read`.

```graphql
query Roles {
  roles {
    id
    name
    description
    permissions {
      id
      code
      description
    }
  }
}
```

### Single role

```graphql
query Role($id: ID!) {
  role(id: $id) {
    id
    name
    description
    permissions {
      id
      code
    }
  }
}
```

### List all permissions

```graphql
query Permissions {
  permissions {
    id
    code
    description
  }
}
```

### Create role

Required: `roles:manage`.

```graphql
mutation CreateRole($input: CreateRoleInput!) {
  createRole(input: $input) {
    id
    name
    description
  }
}
```

```json
{ "input": { "name": "AUDITOR", "description": "Read-only access for compliance reviews" } }
```

Errors: `UNAUTHENTICATED`, `FORBIDDEN`, `BAD_USER_INPUT` (duplicate name).

### Update role

Required: `roles:manage`.

```graphql
mutation UpdateRole($id: ID!, $input: UpdateRoleInput!) {
  updateRole(id: $id, input: $input) {
    id
    name
    description
  }
}
```

```json
{ "id": "<role uuid>", "input": { "description": "Updated description." } }
```

### Delete role

Required: `roles:manage`.

```graphql
mutation DeleteRole($id: ID!) {
  deleteRole(id: $id)
}
```

Errors: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`. Cannot delete a built-in role (`ADMIN` / `USER`).

### Assign role to user

Required: `roles:manage`.

```graphql
mutation AssignRoleToUser($userId: ID!, $roleId: ID!) {
  assignRoleToUser(userId: $userId, roleId: $roleId)
}
```

Side effects: bumps the target user's `token_version` so the new role takes effect on next refresh, and emits `user:role-changed` over Socket.IO so connected clients can invalidate their `me` and `users` caches immediately.

### Revoke role from user

Required: `roles:manage`.

```graphql
mutation RevokeRoleFromUser($userId: ID!, $roleId: ID!) {
  revokeRoleFromUser(userId: $userId, roleId: $roleId)
}
```

### Assign permission to role

Required: `roles:manage`.

```graphql
mutation AssignPermissionToRole($roleId: ID!, $permissionId: ID!) {
  assignPermissionToRole(roleId: $roleId, permissionId: $permissionId)
}
```

### Revoke permission from role

Required: `roles:manage`.

```graphql
mutation RevokePermissionFromRole($roleId: ID!, $permissionId: ID!) {
  revokePermissionFromRole(roleId: $roleId, permissionId: $permissionId)
}
```

---

## Mobile / device tokens

These mutations are called by the mobile client after FCM initialises (only available outside Expo Go). Today the backend just stores tokens in `device_tokens`; **Firebase Admin push delivery is Phase 2** and not yet implemented.

### Register device token

Required: authenticated.

```graphql
mutation RegisterDeviceToken($token: String!, $platform: DevicePlatform!) {
  registerDeviceToken(token: $token, platform: $platform)
}
```

```json
{ "token": "<FCM token>", "platform": "ios" }
```

`platform` is one of `ios`, `android`, `web`.

### Unregister device token

Required: authenticated. Called by the mobile client on logout, **before** the auth store is cleared (so the bearer token is still present).

```graphql
mutation UnregisterDeviceToken($token: String!) {
  unregisterDeviceToken(token: $token)
}
```

```json
{ "token": "<FCM token>" }
```

Errors: `UNAUTHENTICATED`.

---

## Sample curl

Smoke-test the dev backend without a client:

```bash
# Login
curl -s -X POST http://localhost:4000/graphql \
  -H 'Content-Type: application/json' \
  -d '{
    "query": "mutation L($i: LoginInput!){ login(input:$i){ tokens{ accessToken refreshToken } user{ id email mustChangePassword } } }",
    "variables": { "i": { "email": "admin@ingenio.local", "password": "ChangeMe123!" } }
  }'

# Use the returned accessToken for me
curl -s -X POST http://localhost:4000/graphql \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer <accessToken>" \
  -d '{ "query": "{ me { id email roles permissions } }" }'
```
