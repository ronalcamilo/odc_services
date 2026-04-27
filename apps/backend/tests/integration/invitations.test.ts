import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { invitationsService } from "../../src/modules/invitations/invitations.service.js";
import { closeTestPool, getTestPool, migrateTestDb, truncateAll } from "../helpers/db.js";
import { checkDbReachable } from "../helpers/skip-if-no-db.js";

const reachability = await checkDbReachable();
const dbAvailable = reachability.ok;

describe.skipIf(!dbAvailable)("invitations service (integration)", () => {
  let userRoleId = "";
  let inviterId = "";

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
      const { rows: roleRows } = await client.query<{ id: string }>(
        `INSERT INTO roles (name, description) VALUES ('USER', 'Standard') RETURNING id`,
      );
      userRoleId = roleRows[0]!.id;
      const { rows: userRows } = await client.query<{ id: string }>(
        `INSERT INTO users (email, password_hash, status, first_name, last_name)
         VALUES ($1, $2, 'ACTIVE', 'Inv', 'Iter') RETURNING id`,
        ["inviter@example.com", "stub-hash"],
      );
      inviterId = userRows[0]!.id;
    } finally {
      client.release();
    }
  });

  it("invite creates a row and accept creates a user with tokens", async () => {
    const invitation = await invitationsService.invite({
      email: "newuser@example.com",
      roleId: userRoleId,
      invitedById: inviterId,
    });
    expect(invitation.email).toBe("newuser@example.com");

    const pool = getTestPool();
    const { rows: tokenRows } = await pool.query<{ token: string }>(
      `SELECT token FROM invitations WHERE email = $1`,
      ["newuser@example.com"],
    );
    const token = tokenRows[0]!.token;

    const accepted = await invitationsService.accept({
      token,
      password: "FreshPassw0rd!",
      firstName: "New",
      lastName: "User",
    });
    expect(accepted.tokens.accessToken).toBeDefined();
    expect(accepted.user.email).toBe("newuser@example.com");

    const { rows: usedRows } = await pool.query<{ used_at: Date | null }>(
      `SELECT used_at FROM invitations WHERE token = $1`,
      [token],
    );
    expect(usedRows[0]?.used_at).not.toBeNull();
  });

  it("accept rejects an already-used token", async () => {
    const inv = await invitationsService.invite({
      email: "twice@example.com",
      roleId: userRoleId,
      invitedById: inviterId,
    });
    const pool = getTestPool();
    const { rows } = await pool.query<{ token: string }>(
      `SELECT token FROM invitations WHERE id = $1`,
      [inv.id],
    );
    const token = rows[0]!.token;

    await invitationsService.accept({
      token,
      password: "FreshPassw0rd!",
      firstName: "T",
      lastName: "U",
    });
    await expect(
      invitationsService.accept({
        token,
        password: "FreshPassw0rd!",
        firstName: "T",
        lastName: "U",
      }),
    ).rejects.toThrow(/already used/);
  });

  it("accept rejects an expired token", async () => {
    const pool = getTestPool();
    const { rows } = await pool.query<{ token: string }>(
      `INSERT INTO invitations (email, token, role_id, expires_at, invited_by_id)
       VALUES ($1, $2, $3, now() - interval '1 hour', $4)
       RETURNING token`,
      ["expired@example.com", "expired-token-value-1234567890", userRoleId, inviterId],
    );
    await expect(
      invitationsService.accept({
        token: rows[0]!.token,
        password: "FreshPassw0rd!",
        firstName: "E",
        lastName: "X",
      }),
    ).rejects.toThrow(/expired/);
  });
});
