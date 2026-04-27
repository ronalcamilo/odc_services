import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "../../src/lib/password.js";
import { passwordResetService } from "../../src/modules/password-reset/password-reset.service.js";
import { closeTestPool, getTestPool, migrateTestDb, truncateAll } from "../helpers/db.js";
import { checkDbReachable } from "../helpers/skip-if-no-db.js";

const reachability = await checkDbReachable();
const dbAvailable = reachability.ok;

describe.skipIf(!dbAvailable)("password reset service (integration)", () => {
  beforeAll(async () => {
    if (!dbAvailable) return;
    migrateTestDb();
  });

  afterAll(async () => {
    if (!dbAvailable) return;
    await closeTestPool();
  });

  beforeEach(async () => {
    const pool = getTestPool();
    const client = await pool.connect();
    try {
      await truncateAll(client);
    } finally {
      client.release();
    }
  });

  async function seedUser(email: string, password: string): Promise<string> {
    const pool = getTestPool();
    const passwordHash = await hashPassword(password);
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, status, first_name, last_name)
       VALUES ($1, $2, 'ACTIVE', 'P', 'R') RETURNING id`,
      [email, passwordHash],
    );
    return rows[0]!.id;
  }

  it("request returns true even for unknown email (no leak)", async () => {
    const result = await passwordResetService.request({
      email: "nobody@example.com",
    });
    expect(result).toBe(true);
  });

  it("request creates a token row for known active user", async () => {
    await seedUser("known@example.com", "Passw0rd!");
    await passwordResetService.request({ email: "known@example.com" });

    const pool = getTestPool();
    const { rows } = await pool.query(
      `SELECT prt.token, prt.expires_at FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id WHERE u.email = $1`,
      ["known@example.com"],
    );
    expect(rows.length).toBe(1);
  });

  it("reset updates password, marks token used, and revokes refresh tokens", async () => {
    const userId = await seedUser("reset@example.com", "OldPassw0rd!");
    const pool = getTestPool();

    await pool.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
       VALUES ($1, $2, gen_random_uuid(), now() + interval '7 days')`,
      [userId, "stub-refresh-hash"],
    );

    await passwordResetService.request({ email: "reset@example.com" });
    const { rows: tokenRows } = await pool.query<{ token: string }>(
      `SELECT prt.token FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id WHERE u.email = $1`,
      ["reset@example.com"],
    );
    const token = tokenRows[0]!.token;

    const ok = await passwordResetService.reset({
      token,
      newPassword: "NewPassw0rd!",
    });
    expect(ok).toBe(true);

    const { rows: usedRows } = await pool.query<{ used_at: Date | null }>(
      `SELECT used_at FROM password_reset_tokens WHERE token = $1`,
      [token],
    );
    expect(usedRows[0]?.used_at).not.toBeNull();

    const { rows: userRows } = await pool.query<{ password_hash: string }>(
      `SELECT password_hash FROM users WHERE id = $1`,
      [userId],
    );
    const stillOldOk = await verifyPassword(userRows[0]!.password_hash, "OldPassw0rd!");
    expect(stillOldOk).toBe(false);
    const newOk = await verifyPassword(userRows[0]!.password_hash, "NewPassw0rd!");
    expect(newOk).toBe(true);

    const { rows: revokedRows } = await pool.query<{ revoked_at: Date | null }>(
      `SELECT revoked_at FROM refresh_tokens WHERE user_id = $1`,
      [userId],
    );
    expect(revokedRows[0]?.revoked_at).not.toBeNull();
  });

  it("reset rejects an invalid token", async () => {
    await expect(
      passwordResetService.reset({
        token: "definitely-not-a-real-token-xxxxxxxxxxxx",
        newPassword: "Passw0rd!",
      }),
    ).rejects.toThrow();
  });
});
