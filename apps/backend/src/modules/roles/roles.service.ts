import { pool } from "../../db/pool.js";
import { withTransaction } from "../../db/transaction.js";
import { badInputError, forbiddenError, notFoundError } from "../../graphql/errors.js";
import { getIO } from "../../lib/io.js";
import { logger } from "../../lib/logger.js";
import { notificationsService } from "../notifications/notifications.service.js";

import * as repo from "./roles.repository.js";
import type { PermissionDto, RoleDto } from "./roles.types.js";

const SYSTEM_ROLES = new Set(["ADMIN", "USER"]);
const PG_UNIQUE_VIOLATION = "23505";

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: unknown }).code === PG_UNIQUE_VIOLATION
  );
}

async function getUserIdsWithRole(roleId: string): Promise<string[]> {
  const { rows } = await pool.query<{ user_id: string }>(
    `SELECT user_id FROM user_roles WHERE role_id = $1`,
    [roleId],
  );
  return rows.map((r) => r.user_id);
}

function emitRoleChangedToUser(userId: string, roleId: string): void {
  const io = getIO();
  if (io) io.to(`user:${userId}`).emit("user:role-changed", { roleId });
}

async function notifyRoleChange(args: {
  userId: string;
  roleName: string;
  action: "assigned" | "revoked";
}): Promise<void> {
  const verb = args.action === "assigned" ? "granted" : "removed";
  try {
    await notificationsService.sendToUser(args.userId, {
      title: "Your roles changed",
      body: `Role ${args.roleName} was ${verb}.`,
      data: { kind: "role-change", action: args.action, roleName: args.roleName },
    });
  } catch (err) {
    logger.warn({ err, userId: args.userId }, "role-change notification failed");
  }
}

export const rolesService = {
  async listRoles(): Promise<RoleDto[]> {
    return repo.listRoles();
  },

  async listPermissions(): Promise<PermissionDto[]> {
    return repo.listPermissions();
  },

  async getRole(id: string): Promise<RoleDto> {
    const role = await repo.findRoleById(id);
    if (!role) throw notFoundError("Role not found");
    return role;
  },

  async createRole(input: { name: string; description: string | null }): Promise<RoleDto> {
    let id = "";
    try {
      await withTransaction(async (client) => {
        const created = await repo.createRole(client, input);
        id = created.id;
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw badInputError("Role name already exists");
      }
      throw err;
    }
    const role = await repo.findRoleById(id);
    if (!role) throw notFoundError("Role not found after create");
    return role;
  },

  async updateRole(id: string, patch: { description?: string | null }): Promise<RoleDto> {
    const existing = await repo.findRoleById(id);
    if (!existing) throw notFoundError("Role not found");
    await withTransaction(async (client) => {
      await repo.updateRole(client, id, patch);
    });
    const fresh = await repo.findRoleById(id);
    if (!fresh) throw notFoundError("Role not found after update");
    return fresh;
  },

  async deleteRole(id: string): Promise<boolean> {
    const existing = await repo.findRoleById(id);
    if (!existing) throw notFoundError("Role not found");
    if (SYSTEM_ROLES.has(existing.name)) {
      throw forbiddenError("Cannot delete system roles");
    }
    await withTransaction(async (client) => {
      await repo.deleteRole(client, id);
    });
    return true;
  },

  async assignRoleToUser(args: { userId: string; roleId: string }): Promise<boolean> {
    const role = await repo.findRoleById(args.roleId);
    if (!role) throw notFoundError("Role not found");
    if (!(await repo.userExists(args.userId))) {
      throw notFoundError("User not found");
    }
    await withTransaction(async (client) => {
      await repo.assignRoleToUser(client, args.userId, args.roleId);
      await repo.bumpUserTokenVersion(client, args.userId);
    });
    emitRoleChangedToUser(args.userId, args.roleId);
    await notifyRoleChange({ userId: args.userId, roleName: role.name, action: "assigned" });
    return true;
  },

  async revokeRoleFromUser(args: { userId: string; roleId: string }): Promise<boolean> {
    if (!(await repo.userExists(args.userId))) {
      throw notFoundError("User not found");
    }
    const role = await repo.findRoleById(args.roleId);
    await withTransaction(async (client) => {
      await repo.revokeRoleFromUser(client, args.userId, args.roleId);
      await repo.bumpUserTokenVersion(client, args.userId);
    });
    emitRoleChangedToUser(args.userId, args.roleId);
    if (role) {
      await notifyRoleChange({ userId: args.userId, roleName: role.name, action: "revoked" });
    }
    return true;
  },

  async assignPermissionToRole(args: { roleId: string; permissionId: string }): Promise<boolean> {
    const role = await repo.findRoleById(args.roleId);
    if (!role) throw notFoundError("Role not found");
    const perm = await repo.findPermissionById(args.permissionId);
    if (!perm) throw notFoundError("Permission not found");
    await withTransaction(async (client) => {
      await repo.assignPermissionToRole(client, args.roleId, args.permissionId);
      await repo.bumpAffectedUserTokenVersions(client, args.roleId);
    });
    const userIds = await getUserIdsWithRole(args.roleId);
    for (const userId of userIds) {
      emitRoleChangedToUser(userId, args.roleId);
    }
    return true;
  },

  async revokePermissionFromRole(args: { roleId: string; permissionId: string }): Promise<boolean> {
    const role = await repo.findRoleById(args.roleId);
    if (!role) throw notFoundError("Role not found");
    await withTransaction(async (client) => {
      await repo.revokePermissionFromRole(client, args.roleId, args.permissionId);
      await repo.bumpAffectedUserTokenVersions(client, args.roleId);
    });
    const userIds = await getUserIdsWithRole(args.roleId);
    for (const userId of userIds) {
      emitRoleChangedToUser(userId, args.roleId);
    }
    return true;
  },
};
