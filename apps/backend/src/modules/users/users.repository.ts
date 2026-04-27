import type { PoolClient } from "pg";

import { mapRow, mapRows } from "../../db/mappers.js";
import { pool } from "../../db/pool.js";

import type {
  CreateUserInput,
  ListUsersArgs,
  ListUsersResult,
  UpdateUserPatch,
  UserDto,
} from "./users.types.js";

const USER_SELECT_BASE = `
  SELECT u.id, u.email, u.first_name, u.last_name, u.status, u.must_change_password,
         u.created_at, u.updated_at,
         COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.id IS NOT NULL), '{}') AS roles,
         COALESCE(array_agg(DISTINCT p.code) FILTER (WHERE p.id IS NOT NULL), '{}') AS permissions
  FROM users u
  LEFT JOIN user_roles ur ON ur.user_id = u.id
  LEFT JOIN roles r ON r.id = ur.role_id
  LEFT JOIN role_permissions rp ON rp.role_id = r.id
  LEFT JOIN permissions p ON p.id = rp.permission_id
`;

export async function findById(id: string): Promise<UserDto | null> {
  const { rows } = await pool.query(`${USER_SELECT_BASE} WHERE u.id = $1 GROUP BY u.id`, [id]);
  return mapRow<UserDto>(rows[0]);
}

export async function findByEmail(email: string): Promise<UserDto | null> {
  const { rows } = await pool.query(`${USER_SELECT_BASE} WHERE u.email = $1 GROUP BY u.id`, [
    email,
  ]);
  return mapRow<UserDto>(rows[0]);
}

export async function findManyPaginated(args: ListUsersArgs): Promise<ListUsersResult> {
  const { filter = {}, page, limit } = args;
  const where: string[] = [];
  const params: unknown[] = [];

  if (filter.search) {
    params.push(`%${filter.search}%`);
    const idx = params.length;
    where.push(
      `(u.email ILIKE $${idx} OR u.first_name ILIKE $${idx} OR u.last_name ILIKE $${idx})`,
    );
  }
  if (filter.status) {
    params.push(filter.status);
    where.push(`u.status = $${params.length}`);
  }
  if (filter.role) {
    params.push(filter.role);
    where.push(
      `EXISTS (SELECT 1 FROM user_roles ur2 JOIN roles r2 ON r2.id = ur2.role_id WHERE ur2.user_id = u.id AND r2.name = $${params.length})`,
    );
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const offset = (page - 1) * limit;
  params.push(limit, offset);

  const listSql = `
    ${USER_SELECT_BASE}
    ${whereSql}
    GROUP BY u.id
    ORDER BY u.created_at DESC
    LIMIT $${params.length - 1} OFFSET $${params.length}
  `;
  const { rows } = await pool.query(listSql, params);

  const countParams = params.slice(0, params.length - 2);
  const countSql = `SELECT COUNT(DISTINCT u.id)::int AS total FROM users u ${whereSql}`;
  const { rows: countRows } = await pool.query<{ total: number }>(countSql, countParams);

  return {
    items: mapRows<UserDto>(rows),
    total: countRows[0]?.total ?? 0,
    page,
    limit,
  };
}

export async function create(client: PoolClient, input: CreateUserInput): Promise<{ id: string }> {
  const status = input.status ?? "ACTIVE";
  const mustChange = input.mustChangePassword ?? false;
  const { rows } = await client.query<{ id: string }>(
    `INSERT INTO users (email, password_hash, status, must_change_password, first_name, last_name)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      input.email,
      input.passwordHash,
      status,
      mustChange,
      input.firstName ?? null,
      input.lastName ?? null,
    ],
  );
  const id = rows[0]?.id;
  if (!id) throw new Error("user insert returned no id");
  return { id };
}

const UPDATE_COLUMN_WHITELIST: Record<keyof UpdateUserPatch, string> = {
  firstName: "first_name",
  lastName: "last_name",
};

export async function update(
  client: PoolClient,
  id: string,
  patch: UpdateUserPatch,
): Promise<void> {
  const setClauses: string[] = [];
  const params: unknown[] = [];
  for (const [key, value] of Object.entries(patch) as Array<[keyof UpdateUserPatch, unknown]>) {
    if (value === undefined) continue;
    const column = UPDATE_COLUMN_WHITELIST[key];
    params.push(value);
    setClauses.push(`${column} = $${params.length}`);
  }
  if (setClauses.length === 0) return;
  setClauses.push(`updated_at = now()`);
  params.push(id);
  await client.query(
    `UPDATE users SET ${setClauses.join(", ")} WHERE id = $${params.length}`,
    params,
  );
}

export async function softDelete(client: PoolClient, id: string): Promise<void> {
  await client.query(
    `UPDATE users
     SET status = 'INACTIVE', token_version = token_version + 1, updated_at = now()
     WHERE id = $1`,
    [id],
  );
  await client.query(
    `UPDATE refresh_tokens SET revoked_at = now()
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [id],
  );
}
