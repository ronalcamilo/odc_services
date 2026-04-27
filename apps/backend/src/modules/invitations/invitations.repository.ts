import type { PoolClient } from "pg";

import { mapRow, mapRows } from "../../db/mappers.js";
import { pool } from "../../db/pool.js";

import type { InvitationDto, InvitationRow } from "./invitations.types.js";

export interface CreateInvitationInput {
  email: string;
  token: string;
  roleId: string;
  expiresAt: Date;
  invitedById: string | null;
}

export async function createInvitation(
  client: PoolClient,
  input: CreateInvitationInput,
): Promise<{ id: string }> {
  const { rows } = await client.query<{ id: string }>(
    `INSERT INTO invitations (email, token, role_id, expires_at, invited_by_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [input.email, input.token, input.roleId, input.expiresAt, input.invitedById],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error("invitation insert returned no id");
  return { id };
}

export async function findByToken(token: string): Promise<InvitationRow | null> {
  const { rows } = await pool.query(
    `SELECT id, email, token, role_id, expires_at, used_at, invited_by_id, created_at
     FROM invitations WHERE token = $1`,
    [token],
  );
  return mapRow<InvitationRow>(rows[0]);
}

export async function markUsed(client: PoolClient, id: string): Promise<void> {
  await client.query(`UPDATE invitations SET used_at = now() WHERE id = $1 AND used_at IS NULL`, [
    id,
  ]);
}

const PENDING_SQL = `
  SELECT i.id, i.email, i.expires_at, i.used_at, i.created_at,
         r.name AS role_name,
         inv.email AS invited_by_email
  FROM invitations i
  JOIN roles r ON r.id = i.role_id
  LEFT JOIN users inv ON inv.id = i.invited_by_id
  WHERE i.used_at IS NULL AND i.expires_at > now()
  ORDER BY i.created_at DESC
`;

export async function listPending(): Promise<InvitationDto[]> {
  const { rows } = await pool.query(PENDING_SQL);
  return mapRows<InvitationDto>(rows);
}

export async function findRoleNameById(roleId: string): Promise<string | null> {
  const { rows } = await pool.query<{ name: string }>(`SELECT name FROM roles WHERE id = $1`, [
    roleId,
  ]);
  return rows[0]?.name ?? null;
}
