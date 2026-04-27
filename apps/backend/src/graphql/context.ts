import type { Request } from "express";

import { mapRow } from "../db/mappers.js";
import { pool } from "../db/pool.js";
import { verifyAccessToken } from "../lib/jwt.js";
import { logger } from "../lib/logger.js";

import { authenticationError, forbiddenError } from "./errors.js";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  mustChangePassword: boolean;
  tokenVersion: number;
  roles: string[];
  permissions: string[];
}

export interface AppContext {
  user: AuthUser | null;
  req: Request;
}

const USER_BY_ID_SQL = `
  SELECT u.id, u.email, u.first_name, u.last_name, u.status, u.must_change_password, u.token_version,
         COALESCE(array_agg(DISTINCT r.name) FILTER (WHERE r.id IS NOT NULL), '{}') AS roles,
         COALESCE(array_agg(DISTINCT p.code) FILTER (WHERE p.id IS NOT NULL), '{}') AS permissions
  FROM users u
  LEFT JOIN user_roles ur ON ur.user_id = u.id
  LEFT JOIN roles r ON r.id = ur.role_id
  LEFT JOIN role_permissions rp ON rp.role_id = r.id
  LEFT JOIN permissions p ON p.id = rp.permission_id
  WHERE u.id = $1 AND u.status = 'ACTIVE'
  GROUP BY u.id
`;

export async function buildContext({ req }: { req: Request }): Promise<AppContext> {
  const header = req.headers.authorization ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return { user: null, req };

  const token = match[1];
  if (!token) return { user: null, req };

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    logger.debug({ err }, "access token verify failed");
    return { user: null, req };
  }

  try {
    const { rows } = await pool.query(USER_BY_ID_SQL, [payload.userId]);
    const row = rows[0];
    if (!row) return { user: null, req };

    const mapped = mapRow<AuthUser>(row);
    if (!mapped) return { user: null, req };

    if (mapped.tokenVersion !== payload.tokenVersion) {
      return { user: null, req };
    }

    return { user: mapped, req };
  } catch (err) {
    logger.error({ err }, "context user load failed");
    return { user: null, req };
  }
}

export function requireAuth(ctx: AppContext): asserts ctx is AppContext & {
  user: AuthUser;
} {
  if (!ctx.user) throw authenticationError();
}

export function requirePermission(
  ctx: AppContext,
  ...codes: string[]
): asserts ctx is AppContext & { user: AuthUser } {
  requireAuth(ctx);
  const have = new Set(ctx.user!.permissions);
  for (const c of codes) {
    if (!have.has(c)) throw forbiddenError();
  }
}
