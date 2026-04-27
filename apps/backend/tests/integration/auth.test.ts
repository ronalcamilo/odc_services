import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { hashPassword } from "../../src/lib/password.js";
import { authService } from "../../src/modules/auth/auth.service.js";
import { closeTestPool, getTestPool, migrateTestDb, truncateAll } from "../helpers/db.js";
import { checkDbReachable } from "../helpers/skip-if-no-db.js";

const reachability = await checkDbReachable();
const dbAvailable = reachability.ok;

describe.skipIf(!dbAvailable)("auth service (integration)", () => {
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
      `INSERT INTO users (email, password_hash, status, must_change_password, first_name, last_name)
       VALUES ($1, $2, 'ACTIVE', false, 'Test', 'User') RETURNING id`,
      [email, passwordHash],
    );
    const id = rows[0]?.id;
    if (!id) throw new Error("seed failed");
    return id;
  }

  it("login returns tokens and user on valid credentials", async () => {
    await seedUser("alice@example.com", "Passw0rd!");
    const result = await authService.login({
      email: "alice@example.com",
      password: "Passw0rd!",
    });
    expect(result.tokens.accessToken).toMatch(/\./);
    expect(result.tokens.refreshToken).toMatch(/\./);
    expect(result.user.email).toBe("alice@example.com");
  });

  it("login rejects bad password", async () => {
    await seedUser("bob@example.com", "Correcth0rse");
    await expect(
      authService.login({ email: "bob@example.com", password: "wrong" }),
    ).rejects.toThrow(/Invalid credentials/);
  });

  it("refresh rotates tokens and invalidates the old one", async () => {
    await seedUser("carol@example.com", "Passw0rd!");
    const first = await authService.login({
      email: "carol@example.com",
      password: "Passw0rd!",
    });
    const second = await authService.refreshAccessToken({
      refreshToken: first.tokens.refreshToken,
    });
    expect(second.refreshToken).not.toBe(first.tokens.refreshToken);

    await expect(
      authService.refreshAccessToken({
        refreshToken: first.tokens.refreshToken,
      }),
    ).rejects.toThrow(/reuse/);
  });

  it("changePassword bumps token_version and revokes refresh tokens", async () => {
    const id = await seedUser("dave@example.com", "OldPassw0rd!");
    const session = await authService.login({
      email: "dave@example.com",
      password: "OldPassw0rd!",
    });

    await authService.changePassword({
      userId: id,
      currentPassword: "OldPassw0rd!",
      newPassword: "NewPassw0rd!",
    });

    await expect(
      authService.refreshAccessToken({
        refreshToken: session.tokens.refreshToken,
      }),
    ).rejects.toThrow();

    const fresh = await authService.login({
      email: "dave@example.com",
      password: "NewPassw0rd!",
    });
    expect(fresh.tokens.accessToken).toBeDefined();
  });
});
