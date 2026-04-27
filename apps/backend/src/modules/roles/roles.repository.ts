import type { PoolClient } from "pg";

import { mapRow, mapRows } from "../../db/mappers.js";
import { pool } from "../../db/pool.js";

import type { PermissionDto, RoleDto } from "./roles.types.js";

const ROLE_SELECT_BASE = `
  SELECT r.id, r.name, r.description, r.created_at,
         COALESCE(
           json_agg(
             json_build_object(
               'id', p.id,
               'code', p.code,
               'description', p.description,
               'createdAt', p.created_at
             )
           ) FILTER (WHERE p.id IS NOT NULL),
           '[]'::json
         ) AS permissions
  FROM roles r
  LEFT JOIN role_permissions rp ON rp.role_id = r.id
  LEFT JOIN permissions p ON p.id = rp.permission_id
`;

export async function listRoles(): Promise<RoleDto[]> {
  const { rows } = await pool.query(`${ROLE_SELECT_BASE} GROUP BY r.id ORDER BY r.name`);
  return mapRows<RoleDto>(rows);
}

export async function findRoleById(id: string): Promise<RoleDto | null> {
  const { rows } = await pool.query(`${ROLE_SELECT_BASE} WHERE r.id = $1 GROUP BY r.id`, [id]);
  return mapRow<RoleDto>(rows[0]);
}

export async function findRoleByName(name: string): Promise<RoleDto | null> {
  const { rows } = await pool.query(`${ROLE_SELECT_BASE} WHERE r.name = $1 GROUP BY r.id`, [name]);
  return mapRow<RoleDto>(rows[0]);
}

export async function createRole(
  client: PoolClient,
  input: { name: string; description: string | null },
): Promise<{ id: string }> {
  const { rows } = await client.query<{ id: string }>(
    `INSERT INTO roles (name, description) VALUES ($1, $2) RETURNING id`,
    [input.name, input.description],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error("role insert returned no id");
  return { id };
}

export async function updateRole(
  client: PoolClient,
  id: string,
  patch: { description?: string | null },
): Promise<void> {
  if (patch.description === undefined) return;
  await client.query(`UPDATE roles SET description = $1 WHERE id = $2`, [patch.description, id]);
}

export async function deleteRole(client: PoolClient, id: string): Promise<void> {
  await client.query(`DELETE FROM roles WHERE id = $1`, [id]);
}

export async function assignRoleToUser(
  client: PoolClient,
  userId: string,
  roleId: string,
): Promise<void> {
  await client.query(
    `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, roleId],
  );
}

export async function revokeRoleFromUser(
  client: PoolClient,
  userId: string,
  roleId: string,
): Promise<void> {
  await client.query(`DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2`, [
    userId,
    roleId,
  ]);
}

export async function assignPermissionToRole(
  client: PoolClient,
  roleId: string,
  permissionId: string,
): Promise<void> {
  await client.query(
    `INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [roleId, permissionId],
  );
}

export async function revokePermissionFromRole(
  client: PoolClient,
  roleId: string,
  permissionId: string,
): Promise<void> {
  await client.query(`DELETE FROM role_permissions WHERE role_id = $1 AND permission_id = $2`, [
    roleId,
    permissionId,
  ]);
}

export async function listPermissions(): Promise<PermissionDto[]> {
  const { rows } = await pool.query(
    `SELECT id, code, description, created_at FROM permissions ORDER BY code`,
  );
  return mapRows<PermissionDto>(rows);
}

export async function findPermissionById(id: string): Promise<PermissionDto | null> {
  const { rows } = await pool.query(
    `SELECT id, code, description, created_at FROM permissions WHERE id = $1`,
    [id],
  );
  return mapRow<PermissionDto>(rows[0]);
}

export async function bumpAffectedUserTokenVersions(
  client: PoolClient,
  roleId: string,
): Promise<void> {
  await client.query(
    `UPDATE users
     SET token_version = token_version + 1, updated_at = now()
     WHERE id IN (SELECT user_id FROM user_roles WHERE role_id = $1)`,
    [roleId],
  );
}

export async function bumpUserTokenVersion(client: PoolClient, userId: string): Promise<void> {
  await client.query(
    `UPDATE users
     SET token_version = token_version + 1, updated_at = now()
     WHERE id = $1`,
    [userId],
  );
}

export async function userExists(userId: string): Promise<boolean> {
  const { rows } = await pool.query(`SELECT 1 FROM users WHERE id = $1`, [userId]);
  return rows.length > 0;
}
