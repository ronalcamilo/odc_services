import { env } from "../../config/env.js";
import { pool } from "../../db/pool.js";
import { withTransaction } from "../../db/transaction.js";
import { notFoundError } from "../../graphql/errors.js";
import { logger } from "../../lib/logger.js";
import { sendMail } from "../../lib/mailer.js";
import { hashPassword } from "../../lib/password.js";
import { tryConsume } from "../../lib/throttle.js";
import { generateOpaqueToken } from "../../lib/tokens.js";

import * as repo from "./password-reset.repository.js";

const RESET_TTL_MS = 60 * 60 * 1000;

const INVALID_OR_EXPIRED = "Invalid or expired token";

async function sendResetEmail(args: { to: string; link: string }): Promise<void> {
  try {
    await sendMail({
      to: args.to,
      subject: "Reset your password",
      text: `Reset your password: ${args.link}`,
      html: `<p>You requested a password reset.</p>
             <p><a href="${args.link}">Reset your password</a></p>
             <p>If the button does not work, copy this URL: ${args.link}</p>
             <p>This link expires in 1 hour. If you did not request this, ignore this email.</p>`,
    });
  } catch (err) {
    logger.warn({ err, to: args.to }, "password reset email failed");
  }
}

export const passwordResetService = {
  async request(args: { email: string }): Promise<boolean> {
    const throttleKey = `pwreset:${args.email.toLowerCase()}`;
    if (
      !tryConsume(
        throttleKey,
        env.RATE_LIMIT_PASSWORD_RESET_MAX,
        env.RATE_LIMIT_PASSWORD_RESET_WINDOW_MS,
      )
    ) {
      logger.warn({ email: args.email }, "password reset throttle exhausted");
      return true;
    }

    const { rows } = await pool.query<{ id: string; status: string }>(
      `SELECT id, status FROM users WHERE email = $1`,
      [args.email],
    );
    const user = rows[0];
    if (!user || user.status !== "ACTIVE") {
      return true;
    }

    const token = generateOpaqueToken(32);
    const expiresAt = new Date(Date.now() + RESET_TTL_MS);

    await withTransaction(async (client) => {
      await repo.createResetToken(client, {
        userId: user.id,
        token,
        expiresAt,
      });
    });

    const link = `${env.APP_WEB_URL}/reset-password?token=${encodeURIComponent(token)}`;
    await sendResetEmail({ to: args.email, link });

    return true;
  },

  async reset(args: { token: string; newPassword: string }): Promise<boolean> {
    const row = await repo.findByToken(args.token);
    if (!row) throw notFoundError(INVALID_OR_EXPIRED);
    if (row.usedAt !== null) throw notFoundError(INVALID_OR_EXPIRED);
    if (row.expiresAt.getTime() < Date.now()) {
      throw notFoundError(INVALID_OR_EXPIRED);
    }

    const passwordHash = await hashPassword(args.newPassword);

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users
         SET password_hash = $1,
             must_change_password = false,
             token_version = token_version + 1,
             updated_at = now()
         WHERE id = $2`,
        [passwordHash, row.userId],
      );
      await repo.markUsed(client, row.id);
      await client.query(
        `UPDATE refresh_tokens SET revoked_at = now()
         WHERE user_id = $1 AND revoked_at IS NULL`,
        [row.userId],
      );
    });

    return true;
  },
};
