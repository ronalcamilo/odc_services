# Runbook

On-call playbook for production incidents. Each scenario lists symptoms, immediate actions, and follow-up.

> **Conventions.** "Backend" refers to the Railway service; "DB" refers to the managed Postgres attached to it. Replace `<RAILWAY_SERVICE_NAME>`, `<DATABASE_URL>`, etc. with real values from the Railway dashboard / `1Password`.

---

## 1. Database is down

**Symptoms:** Backend `/graphql` returns 500. Sentry spike on `Error: Connection terminated` or `ECONNREFUSED`. Health probes fail.

**Immediate actions:**

```bash
# 1. Check Railway status page and the DB add-on dashboard.
# 2. From a developer machine with prod creds:
psql "$PROD_DATABASE_URL" -c "SELECT 1;"

# 3. If it connects but is slow:
psql "$PROD_DATABASE_URL" -c "SELECT pid, state, query_start, query FROM pg_stat_activity WHERE state != 'idle' ORDER BY query_start LIMIT 20;"

# 4. If it does not connect, capture the error and check Railway metrics
#    (CPU / memory / disk / connection count).
```

**Escalation:** If Railway-side, open a support ticket with the project ID. If our-side (e.g. connection storm from a runaway worker), scale the backend down to 1 replica to stop the storm:

```bash
railway service --service <RAILWAY_SERVICE_NAME>  # confirm
railway scale --replicas 1
```

**Customer comms template:**

> We are investigating elevated error rates on the Ingenio platform. Logins and dashboards may be temporarily unavailable. Updates every 15 minutes.

**Follow-up:** Post-mortem within 48h. Confirm Postgres backups ran during the outage window. Re-check connection pool sizing.

---

## 2. Production Postgres disk full

**Symptoms:** Migrations or writes fail with `could not extend file ...: No space left on device`. Reads still work for a short while.

**Immediate actions:**

```bash
# 1. Free obvious space first — old reset/invitation tokens.
psql "$PROD_DATABASE_URL" <<'SQL'
DELETE FROM password_reset_tokens WHERE expires_at < now() - interval '7 days' OR used_at IS NOT NULL;
DELETE FROM invitations WHERE used_at IS NOT NULL OR expires_at < now() - interval '30 days';
DELETE FROM refresh_tokens WHERE revoked_at < now() - interval '30 days' OR expires_at < now();
SQL

# 2. Manual VACUUM to reclaim space (FULL only if you can take a write lock briefly):
psql "$PROD_DATABASE_URL" -c "VACUUM (VERBOSE, ANALYZE);"

# 3. Scale up the DB disk in the Railway dashboard.
```

**Follow-up:** Schedule a recurring cleanup job (cron + a SQL script) for stale `refresh_tokens`, `invitations`, `password_reset_tokens`. Alert when disk is >80% used.

---

## 3. Refresh-token reuse detected for many users at once

**Symptoms:** Spike of `UNAUTHENTICATED` errors immediately after refresh. Logs show many `refresh_tokens` rows being marked `revoked_at` for distinct families. Strong signal of a token leak (extension, MITM, leaked log).

**Immediate actions:**

```bash
# Force every user to re-login by rotating the refresh secret.
# This invalidates *all* outstanding refresh tokens (signature mismatch).
# In Railway: set JWT_REFRESH_SECRET to a fresh value, then redeploy.

# Optional: also bump every user's token_version to invalidate access tokens too.
psql "$PROD_DATABASE_URL" -c "UPDATE users SET token_version = token_version + 1;"
```

**Follow-up:** Comb logs for the source IP / user agent of the leak. Audit any new browser extension, plugin, or third-party script. Consider shortening `JWT_REFRESH_TTL` temporarily.

---

## 4. JWT secret rotation (planned)

The current code accepts exactly one access secret and one refresh secret per process. There is **no built-in dual-secret support**, so a clean rotation looks like this:

1. Pick a maintenance window with low traffic (or accept that all users will re-login).
2. Generate new 32+ char secrets: `openssl rand -base64 48` for each.
3. Update `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in Railway.
4. Trigger a redeploy. All existing access tokens will fail signature verification on next use — clients will hit refresh, fail, be logged out, and log back in.
5. Communicate the planned re-login window in advance.

**If staged rollout is required:** add a `JWT_ACCESS_SECRET_PREVIOUS` env var, modify `verifyAccessToken` (`apps/backend/src/lib/jwt.ts`) to try the previous secret on failure, deploy, wait for `JWT_ACCESS_TTL`, then remove the previous secret. This is **not implemented today** — it requires a code change.

---

## 5. Sentry error spike

**Symptoms:** Sentry alert fires; error rate above baseline.

**Immediate actions:**

1. In Sentry, group by **issue** to find the dominant exception. The Apollo plugin filters out `UNAUTHENTICATED`, `FORBIDDEN`, `BAD_USER_INPUT`, `NOT_FOUND`, `MUST_CHANGE_PASSWORD`, `TOO_MANY_REQUESTS`, so anything you see is unexpected.
2. Check if the spike correlates with a deploy. Roll back the backend if so:
   ```bash
   railway rollback
   ```
3. For mobile crashes, verify sourcemaps were uploaded — issue stack traces should resolve to source filenames, not `index.android.bundle`. If not, re-run the build with `SENTRY_AUTH_TOKEN` set as an EAS secret (`eas secret:create --scope project --name SENTRY_AUTH_TOKEN`).

**Follow-up:** Add a regression test for the failing path. Adjust Sentry sample rate (`SENTRY_TRACES_SAMPLE_RATE` / `VITE_SENTRY_TRACES_SAMPLE_RATE` / `EXPO_PUBLIC_SENTRY_TRACES_SAMPLE_RATE`) if cardinality is the issue.

---

## 6. FCM rate limited

**Symptoms:** (When Phase 2 lands.) Push delivery returns `quota-exceeded` or `429`. Mobile clients receive few or no notifications.

**Immediate actions:**

1. Check the Firebase Console quota dashboard for the project.
2. Implement exponential backoff in the push worker; cap retries at 3 with jitter.
3. For severely degraded delivery, fall back to in-app realtime via Socket.IO (`notification:new` is already wired) and an in-app banner explaining push is delayed.

**Follow-up:** Request a quota increase from Firebase support. Consider sharding by topic to spread load across multiple Firebase projects.

---

## 7. Email delivery failing (SMTP provider down)

**Symptoms:** `requestPasswordReset` and `inviteUser` succeed at the GraphQL layer (they return `true`/the invitation row) but no email arrives. Pino logs show SMTP timeouts.

**Note:** `requestPasswordReset` is intentionally silent — it always returns `true` to prevent enumeration. So Sentry won't fire on user-side failure.

**Immediate actions:**

1. Check the SMTP provider's status page.
2. Switch to a fallback provider by updating `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` in Railway and redeploying.
3. Show an in-app banner: "Email delivery is currently delayed; if you don't receive your password reset within 5 minutes, contact support."

**Follow-up:** Configure a secondary SMTP provider in advance and a one-line failover (e.g. an env-flag-controlled provider switch).

---

## 8. Migration failed mid-deploy

**Symptoms:** `deploy-backend.yml` fails on the "Run migrations against production" step. Backend pods may already be running with the **old** schema, or the deploy may have aborted before the new code went live.

**Important:** `node-pg-migrate` runs **each migration** in a transaction by default. A migration that fails partway through is rolled back — you should not see partial-state schemas. But the step that fails halts the workflow before deploy.

**Immediate actions:**

1. Read the migration error from the workflow log. Common causes: a column already exists, a constraint conflict on existing data, or insufficient privileges.
2. Decide:
   - **Migration was wrong:** open a hotfix PR, revert or fix the migration locally, push.
   - **Migration is fine but data is dirty:** fix the data, then re-run the workflow.
3. Verify schema state before retrying:
   ```bash
   psql "$PROD_DATABASE_URL" -c "SELECT * FROM pgmigrations ORDER BY id DESC LIMIT 5;"
   ```
4. If a migration ran but a follow-up failed (rare; only for non-transactional DDL), roll it back:
   ```bash
   pnpm --filter @app/backend exec node-pg-migrate down 1 \
     --database-url-var PROD_DATABASE_URL
   ```

**Follow-up:** Add the migration's failure mode to the migration's `up` (e.g. `IF NOT EXISTS`, `ON CONFLICT DO NOTHING`). Test rollback locally with `pnpm --filter @app/backend db:rollback`.

---

## 9. Suspected token leak / mass logout needed

**Symptoms:** Reports of unauthorized access from unfamiliar IPs, or a clear leak signal (token paste in a public log).

**Immediate actions:**

```bash
# Fastest: invalidate every outstanding access AND refresh token.
# Bumping token_version invalidates access tokens; revoking refresh_tokens
# rows invalidates refresh tokens.

psql "$PROD_DATABASE_URL" <<'SQL'
UPDATE users SET token_version = token_version + 1;
UPDATE refresh_tokens SET revoked_at = now() WHERE revoked_at IS NULL;
SQL
```

After this, every user has to log in again. Their next request will hit `UNAUTHENTICATED`, fail to refresh, and be redirected to `/login`.

**Follow-up:** Identify the leak source. Force password reset for affected users via a custom SQL `UPDATE users SET must_change_password = true WHERE id IN (…);`. Notify users via email (`requestPasswordReset` for each) and an in-app banner.

---

## 10. Admin user locked out

**Symptoms:** No admin can log in. `pendingInvitations` is unreachable because the only admin is locked out.

**Recovery via direct DB access (last resort):**

```bash
# 1. Generate a new argon2id hash on a developer machine.
node -e "import('argon2').then(a=>a.hash('NewTempPassword123!',{type:a.argon2id,memoryCost:19456}).then(console.log))"
# Copy the resulting "$argon2id$..." string.

# 2. Reset the password and force a change on next login.
psql "$PROD_DATABASE_URL" <<SQL
UPDATE users
   SET password_hash = '<paste the hash>',
       must_change_password = true,
       token_version = token_version + 1
 WHERE email = 'admin@ingenio.local';
SQL

# 3. Hand the temp password to the admin via a secure channel.
#    They log in, get redirected to /change-password, and set a new one.
```

**Follow-up:** Always keep a break-glass admin (a second account with the `ADMIN` role) so this scenario doesn't require DB access.
