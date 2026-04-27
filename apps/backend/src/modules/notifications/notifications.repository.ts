import type { PoolClient } from "pg";

import { mapRow, mapRows } from "../../db/mappers.js";
import { pool } from "../../db/pool.js";

import type { DevicePlatform, DeviceTokenRow } from "./notifications.types.js";

export interface UpsertDeviceTokenInput {
  userId: string;
  token: string;
  platform: DevicePlatform;
}

export async function upsertDeviceToken(
  client: PoolClient,
  input: UpsertDeviceTokenInput,
): Promise<{ id: string }> {
  const { rows } = await client.query<{ id: string }>(
    `INSERT INTO device_tokens (user_id, token, platform)
     VALUES ($1, $2, $3)
     ON CONFLICT (token) DO UPDATE
       SET user_id = EXCLUDED.user_id,
           platform = EXCLUDED.platform
     RETURNING id`,
    [input.userId, input.token, input.platform],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error("device_token upsert returned no id");
  return { id };
}

export async function deleteDeviceTokenForUser(
  client: PoolClient,
  userId: string,
  token: string,
): Promise<void> {
  await client.query(`DELETE FROM device_tokens WHERE user_id = $1 AND token = $2`, [
    userId,
    token,
  ]);
}

export async function getDeviceTokensByUserId(userId: string): Promise<DeviceTokenRow[]> {
  const { rows } = await pool.query(
    `SELECT id, user_id, token, platform, created_at
     FROM device_tokens
     WHERE user_id = $1`,
    [userId],
  );
  return mapRows<DeviceTokenRow>(rows);
}

export async function findDeviceTokenByToken(token: string): Promise<DeviceTokenRow | null> {
  const { rows } = await pool.query(
    `SELECT id, user_id, token, platform, created_at
     FROM device_tokens
     WHERE token = $1`,
    [token],
  );
  return mapRow<DeviceTokenRow>(rows[0]);
}

export async function getTokensByUserIds(userIds: string[]): Promise<DeviceTokenRow[]> {
  if (userIds.length === 0) return [];
  const { rows } = await pool.query(
    `SELECT id, user_id, token, platform, created_at
     FROM device_tokens
     WHERE user_id = ANY($1::uuid[])`,
    [userIds],
  );
  return mapRows<DeviceTokenRow>(rows);
}

export async function getUserIdsByRoleName(roleName: string): Promise<string[]> {
  const { rows } = await pool.query<{ user_id: string }>(
    `SELECT DISTINCT ur.user_id
     FROM user_roles ur
     JOIN roles r ON r.id = ur.role_id
     WHERE r.name = $1`,
    [roleName],
  );
  return rows.map((r) => r.user_id);
}

export async function deleteTokensByValues(tokens: string[]): Promise<number> {
  if (tokens.length === 0) return 0;
  const { rowCount } = await pool.query(
    `DELETE FROM device_tokens WHERE token = ANY($1::text[])`,
    [tokens],
  );
  return rowCount ?? 0;
}
