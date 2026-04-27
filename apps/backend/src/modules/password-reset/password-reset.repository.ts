import type { PoolClient } from "pg";

import { mapRow } from "../../db/mappers.js";
import { pool } from "../../db/pool.js";

import type { PasswordResetTokenRow } from "./password-reset.types.js";

export interface CreateResetTokenInput {
  userId: string;
  token: string;
  expiresAt: Date;
}

export async function createResetToken(
  client: PoolClient,
  input: CreateResetTokenInput,
): Promise<{ id: string }> {
  const { rows } = await client.query<{ id: string }>(
    `INSERT INTO password_reset_tokens (user_id, token, expires_at)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [input.userId, input.token, input.expiresAt],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error("password_reset_token insert returned no id");
  return { id };
}

export async function findByToken(token: string): Promise<PasswordResetTokenRow | null> {
  const { rows } = await pool.query(
    `SELECT id, user_id, token, expires_at, used_at, created_at
     FROM password_reset_tokens WHERE token = $1`,
    [token],
  );
  return mapRow<PasswordResetTokenRow>(rows[0]);
}

export async function markUsed(client: PoolClient, id: string): Promise<void> {
  await client.query(
    `UPDATE password_reset_tokens SET used_at = now() WHERE id = $1 AND used_at IS NULL`,
    [id],
  );
}
