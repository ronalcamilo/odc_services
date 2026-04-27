import { env } from "../config/env.js";
import { pool } from "../db/pool.js";
import { withTransaction } from "../db/transaction.js";
import { logger } from "../lib/logger.js";
import { hashPassword } from "../lib/password.js";

const ROLES: Array<{ name: string; description: string }> = [
  { name: "ADMIN", description: "Full system access" },
  { name: "USER", description: "Standard user" },
];

const PERMISSIONS: Array<{ code: string; description: string }> = [
  { code: "users:read", description: "List and view users" },
  { code: "users:create", description: "Create users directly" },
  { code: "users:update", description: "Update other users" },
  { code: "users:delete", description: "Deactivate users" },
  { code: "users:invite", description: "Invite users by email" },
  { code: "roles:read", description: "List roles and permissions" },
  { code: "roles:manage", description: "Create, update, delete roles and assignments" },
  { code: "notifications:test", description: "Send test notifications (debug/QA)" },
];

const ADMIN_PERMISSIONS = PERMISSIONS.map((p) => p.code);
const USER_PERMISSIONS = ["users:read"];

async function main(): Promise<void> {
  await withTransaction(async (client) => {
    const roleIds = new Map<string, string>();
    for (const r of ROLES) {
      await client.query(
        `INSERT INTO roles (name, description) VALUES ($1, $2)
         ON CONFLICT (name) DO NOTHING`,
        [r.name, r.description],
      );
      const { rows } = await client.query<{ id: string }>(`SELECT id FROM roles WHERE name = $1`, [
        r.name,
      ]);
      const id = rows[0]?.id;
      if (!id) throw new Error(`role ${r.name} missing after upsert`);
      roleIds.set(r.name, id);
      logger.info({ role: r.name, id }, "seed: role ready");
    }

    const permissionIds = new Map<string, string>();
    for (const p of PERMISSIONS) {
      await client.query(
        `INSERT INTO permissions (code, description) VALUES ($1, $2)
         ON CONFLICT (code) DO NOTHING`,
        [p.code, p.description],
      );
      const { rows } = await client.query<{ id: string }>(
        `SELECT id FROM permissions WHERE code = $1`,
        [p.code],
      );
      const id = rows[0]?.id;
      if (!id) throw new Error(`permission ${p.code} missing after upsert`);
      permissionIds.set(p.code, id);
    }
    logger.info({ count: permissionIds.size }, "seed: permissions ready");

    async function attachPermissions(roleName: string, codes: string[]): Promise<void> {
      const roleId = roleIds.get(roleName);
      if (!roleId) throw new Error(`role ${roleName} not found`);
      for (const code of codes) {
        const permId = permissionIds.get(code);
        if (!permId) throw new Error(`permission ${code} not found`);
        await client.query(
          `INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [roleId, permId],
        );
      }
    }

    await attachPermissions("ADMIN", ADMIN_PERMISSIONS);
    await attachPermissions("USER", USER_PERMISSIONS);
    logger.info("seed: role_permissions wired");

    const adminEmail = env.ADMIN_BOOTSTRAP_EMAIL;
    const adminPassword = env.ADMIN_BOOTSTRAP_PASSWORD;
    const passwordHash = await hashPassword(adminPassword);

    await client.query(
      `INSERT INTO users (email, password_hash, status, must_change_password, first_name, last_name)
       VALUES ($1, $2, 'ACTIVE', true, 'Admin', 'Bootstrap')
       ON CONFLICT (email) DO NOTHING`,
      [adminEmail, passwordHash],
    );
    const { rows: adminRows } = await client.query<{ id: string }>(
      `SELECT id FROM users WHERE email = $1`,
      [adminEmail],
    );
    const adminId = adminRows[0]?.id;
    if (!adminId) throw new Error("admin user missing after upsert");

    const adminRoleId = roleIds.get("ADMIN");
    if (!adminRoleId) throw new Error("ADMIN role id missing");
    await client.query(
      `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [adminId, adminRoleId],
    );

    logger.info(
      {
        roles: roleIds.size,
        permissions: permissionIds.size,
        admin: adminEmail,
      },
      "seed complete",
    );
  });
}

main()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    logger.error({ err }, "seed failed");
    await pool.end();
    process.exit(1);
  });
