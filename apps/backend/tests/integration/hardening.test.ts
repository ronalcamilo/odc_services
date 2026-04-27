import pino from "pino";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { hashPassword } from "../../src/lib/password.js";
import { initSentry, Sentry } from "../../src/lib/sentry.js";
import { resetThrottle } from "../../src/lib/throttle.js";
import { authService } from "../../src/modules/auth/auth.service.js";
import { passwordResetService } from "../../src/modules/password-reset/password-reset.service.js";
import { closeTestPool, getTestPool, migrateTestDb, truncateAll } from "../helpers/db.js";
import { checkDbReachable } from "../helpers/skip-if-no-db.js";

const reachability = await checkDbReachable();
const dbAvailable = reachability.ok;

describe("hardening: pure (no DB)", () => {
  it("pino redact masks sensitive fields", () => {
    const chunks: string[] = [];
    const stream = {
      write: (chunk: string) => {
        chunks.push(chunk);
        return true;
      },
    };
    const log = pino(
      {
        level: "info",
        redact: {
          paths: ["*.password", "*.refreshToken", "*.input.password", "password", "refreshToken"],
          censor: "[REDACTED]",
        },
      },
      stream as unknown as NodeJS.WritableStream,
    );

    log.info(
      {
        password: "secret123",
        refreshToken: "abc.def.xyz",
        input: { password: "another" },
      },
      "test event",
    );

    const out = chunks.join("");
    expect(out).not.toContain("secret123");
    expect(out).not.toContain("abc.def.xyz");
    expect(out).not.toContain("another");
    expect(out).toContain("[REDACTED]");
  });

  it("Sentry SDK doesn't crash with empty DSN", () => {
    expect(() => {
      initSentry();
      Sentry.captureException(new Error("test"));
    }).not.toThrow();
  });
});

describe.skipIf(!dbAvailable)("hardening: throttles (integration)", () => {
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

  function loginKey(email: string): string {
    return `login:unknown:${email.toLowerCase()}`;
  }

  it("login throttle blocks the 6th attempt", async () => {
    const email = "throttle1@example.com";
    resetThrottle(loginKey(email));
    await seedUser(email, "Passw0rd!");

    for (let i = 0; i < 5; i++) {
      await expect(authService.login({ email, password: "wrong-password" })).rejects.toThrow(
        /Invalid credentials/,
      );
    }

    await expect(authService.login({ email, password: "wrong-password" })).rejects.toMatchObject({
      extensions: { code: "TOO_MANY_REQUESTS" },
    });

    resetThrottle(loginKey(email));
  });

  it("successful login resets the throttle", async () => {
    const email = "throttle2@example.com";
    resetThrottle(loginKey(email));
    await seedUser(email, "Passw0rd!");

    for (let i = 0; i < 4; i++) {
      await expect(authService.login({ email, password: "wrong" })).rejects.toThrow(
        /Invalid credentials/,
      );
    }

    const ok = await authService.login({ email, password: "Passw0rd!" });
    expect(ok.tokens.accessToken).toMatch(/\./);

    for (let i = 0; i < 4; i++) {
      await expect(authService.login({ email, password: "wrong" })).rejects.toThrow(
        /Invalid credentials/,
      );
    }

    resetThrottle(loginKey(email));
  });

  it("password-reset throttle silently caps at 3 per hour per email", async () => {
    const email = "pwthrottle@example.com";
    const key = `pwreset:${email.toLowerCase()}`;
    resetThrottle(key);
    await seedUser(email, "Passw0rd!");

    for (let i = 0; i < 4; i++) {
      const result = await passwordResetService.request({ email });
      expect(result).toBe(true);
    }

    const pool = getTestPool();
    const { rows } = await pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id WHERE u.email = $1`,
      [email],
    );
    expect(rows[0]?.count).toBe("3");

    resetThrottle(key);
  });
});
