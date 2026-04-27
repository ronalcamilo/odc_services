import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Pool, type PoolClient } from "pg";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let testPool: Pool | null = null;

export function getTestPool(): Pool {
  if (testPool) return testPool;
  const url = process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL_TEST (or DATABASE_URL) must be set for tests");
  }
  testPool = new Pool({ connectionString: url });
  return testPool;
}

/**
 * Run pending migrations against the test DB by spawning node-pg-migrate
 * with DATABASE_URL overridden to DATABASE_URL_TEST.
 */
export function migrateTestDb(): void {
  const cwd = path.resolve(__dirname, "..", "..");
  const url = process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL_TEST is required to run test migrations");
  }
  const result = spawnSync("pnpm", ["exec", "node-pg-migrate", "up"], {
    cwd,
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error(`node-pg-migrate exited with ${result.status ?? "?"}`);
  }
}

const TRUNCATE_SQL = `
  TRUNCATE
    users,
    roles,
    permissions,
    user_roles,
    role_permissions,
    invitations,
    password_reset_tokens,
    device_tokens,
    refresh_tokens
  RESTART IDENTITY CASCADE
`;

export async function truncateAll(client: PoolClient): Promise<void> {
  await client.query(TRUNCATE_SQL);
}

export async function closeTestPool(): Promise<void> {
  if (testPool) {
    await testPool.end();
    testPool = null;
  }
}
