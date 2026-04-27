import type { PoolClient } from "pg";

import { mapRow } from "../../db/mappers.js";
import { pool } from "../../db/pool.js";

import type { RefreshTokenRow, UserAuthRow } from "./auth.types.js";

const USER_AUTH_COLUMNS = `
  id, email, password_hash, status, must_change_password, token_version,
  first_name, last_name
`;

export async function findUserAuthByEmail(email: string): Promise<UserAuthRow | null> {
  const { rows } = await pool.query(`SELECT ${USER_AUTH_COLUMNS} FROM users WHERE email = $1`, [
    email,
  ]);
  return mapRow<UserAuthRow>(rows[0]);
}

export async function findUserAuthById(id: string): Promise<UserAuthRow | null> {
  const { rows } = await pool.query(`SELECT ${USER_AUTH_COLUMNS} FROM users WHERE id = $1`, [id]);
  return mapRow<UserAuthRow>(rows[0]);
}

export async function getUserPermissions(userId: string): Promise<string[]> {
  const { rows } = await pool.query<{ code: string }>(
    `SELECT DISTINCT p.code
     FROM user_roles ur
     JOIN role_permissions rp ON rp.role_id = ur.role_id
     JOIN permissions p ON p.id = rp.permission_id
     WHERE ur.user_id = $1`,
    [userId],
  );
  return rows.map((r) => r.code);
}

export async function bumpUserTokenVersion(client: PoolClient, userId: string): Promise<void> {
  await client.query(
    `UPDATE users SET token_version = token_version + 1, updated_at = now() WHERE id = $1`,
    [userId],
  );
}

export async function updateUserPassword(
  client: PoolClient,
  userId: string,
  passwordHash: string,
): Promise<void> {
  await client.query(
    `UPDATE users
     SET password_hash = $1, must_change_password = false, updated_at = now()
     WHERE id = $2`,
    [passwordHash, userId],
  );
}

export interface CreateRefreshTokenInput {
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  userAgent?: string | null;
  ip?: string | null;
}

export async function createRefreshToken(
  client: PoolClient,
  input: CreateRefreshTokenInput,
): Promise<{ id: string }> {
  const { rows } = await client.query<{ id: string }>(
    `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      input.userId,
      input.tokenHash,
      input.familyId,
      input.expiresAt,
      input.userAgent ?? null,
      input.ip ?? null,
    ],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error("refresh_token insert returned no id");
  return { id };
}

export async function findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRow | null> {
  const { rows } = await pool.query(
    `SELECT id, user_id, token_hash, family_id, expires_at, revoked_at,
            replaced_by_id, user_agent, ip, created_at
     FROM refresh_tokens WHERE token_hash = $1`,
    [tokenHash],
  );
  return mapRow<RefreshTokenRow>(rows[0]);
}

export async function markRefreshTokenReplaced(
  client: PoolClient,
  id: string,
  replacedById: string,
): Promise<void> {
  await client.query(
    `UPDATE refresh_tokens
     SET revoked_at = now(), replaced_by_id = $2
     WHERE id = $1 AND revoked_at IS NULL`,
    [id, replacedById],
  );
}

export async function revokeRefreshTokenFamily(
  client: PoolClient,
  familyId: string,
): Promise<void> {
  await client.query(
    `UPDATE refresh_tokens
     SET revoked_at = now()
     WHERE family_id = $1 AND revoked_at IS NULL`,
    [familyId],
  );
}

export async function revokeAllUserRefreshTokens(
  client: PoolClient,
  userId: string,
): Promise<void> {
  await client.query(
    `UPDATE refresh_tokens
     SET revoked_at = now()
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId],
  );
}
