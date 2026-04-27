import { Pool } from "pg";

import { logger } from "../../src/lib/logger.js";

export interface DbReachability {
  ok: boolean;
  reason?: string;
}

export async function checkDbReachable(): Promise<DbReachability> {
  const url = process.env.DATABASE_URL;
  if (!url) return { ok: false, reason: "DATABASE_URL is not set" };
  const pool = new Pool({ connectionString: url, connectionTimeoutMillis: 1500 });
  try {
    await pool.query("SELECT 1");
    return { ok: true };
  } catch (err) {
    logger.debug({ err }, "test db unreachable");
    return { ok: false, reason: (err as Error).message };
  } finally {
    await pool.end();
  }
}
