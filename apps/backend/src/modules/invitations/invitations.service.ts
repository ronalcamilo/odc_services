import { randomUUID } from "node:crypto";

import { env } from "../../config/env.js";
import { withTransaction } from "../../db/transaction.js";
import { badInputError, forbiddenError, notFoundError } from "../../graphql/errors.js";
import { signAccessToken, signRefreshToken } from "../../lib/jwt.js";
import { logger } from "../../lib/logger.js";
import { sendMail } from "../../lib/mailer.js";
import { hashPassword } from "../../lib/password.js";
import { generateOpaqueToken, hashToken } from "../../lib/tokens.js";
import { createRefreshToken } from "../auth/auth.repository.js";
import type { Tokens } from "../auth/auth.types.js";
import { notificationsService } from "../notifications/notifications.service.js";
import { usersService, type UserDto } from "../users/users.service.js";

import * as repo from "./invitations.repository.js";
import type { InvitationDto } from "./invitations.types.js";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface InviteUserInput {
  email: string;
  roleId: string;
  invitedById: string;
}

export interface AcceptInvitationInput {
  token: string;
  password: string;
  firstName: string;
  lastName: string;
  userAgent?: string | null;
  ip?: string | null;
}

export interface AcceptInvitationResult {
  tokens: Tokens;
  user: UserDto;
}

async function sendInviteEmail(args: {
  to: string;
  link: string;
  roleName: string;
}): Promise<void> {
  try {
    await sendMail({
      to: args.to,
      subject: "You've been invited to Ingenio",
      text: `You have been invited as ${args.roleName}. Accept here: ${args.link}`,
      html: `<p>You have been invited as <strong>${args.roleName}</strong>.</p>
             <p><a href="${args.link}">Accept invitation</a></p>
             <p>If the button does not work, copy this URL: ${args.link}</p>`,
    });
  } catch (err) {
    logger.warn({ err, to: args.to }, "invitation email failed");
  }
}

async function sendWelcomeEmail(to: string): Promise<void> {
  try {
    await sendMail({
      to,
      subject: "Welcome to Ingenio",
      text: "Your account is ready. You can now sign in.",
      html: "<p>Your account is ready. You can now sign in.</p>",
    });
  } catch (err) {
    logger.warn({ err, to }, "welcome email failed");
  }
}

export const invitationsService = {
  async invite(input: InviteUserInput): Promise<InvitationDto> {
    const roleName = await repo.findRoleNameById(input.roleId);
    if (!roleName) throw notFoundError("Role not found");

    const existing = await usersService.findByEmail(input.email);
    if (existing) throw badInputError("User already exists");

    const token = generateOpaqueToken(32);
    const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

    let invitationId = "";
    await withTransaction(async (client) => {
      const created = await repo.createInvitation(client, {
        email: input.email,
        token,
        roleId: input.roleId,
        expiresAt,
        invitedById: input.invitedById,
      });
      invitationId = created.id;
    });

    const link = `${env.APP_WEB_URL}/accept-invitation?token=${encodeURIComponent(token)}`;
    await sendInviteEmail({ to: input.email, link, roleName });

    const inviter = await usersService.findById(input.invitedById);
    return {
      id: invitationId,
      email: input.email,
      expiresAt,
      usedAt: null,
      roleName,
      invitedByEmail: inviter?.email ?? null,
      createdAt: new Date(),
    };
  },

  async accept(input: AcceptInvitationInput): Promise<AcceptInvitationResult> {
    const invitation = await repo.findByToken(input.token);
    if (!invitation) throw notFoundError("Invitation not found");
    if (invitation.usedAt !== null) {
      throw forbiddenError("Invitation already used");
    }
    if (invitation.expiresAt.getTime() < Date.now()) {
      throw forbiddenError("Invitation expired");
    }

    const existing = await usersService.findByEmail(invitation.email);
    if (existing) throw badInputError("User already exists");

    const passwordHash = await hashPassword(input.password);
    const familyId = randomUUID();
    const jti = randomUUID();

    let userId = "";
    let refreshExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);
    let refreshToken = "";
    let permissions: string[] = [];

    await withTransaction(async (client) => {
      const userInsert = await client.query<{ id: string }>(
        `INSERT INTO users (email, password_hash, status, must_change_password, first_name, last_name)
         VALUES ($1, $2, 'ACTIVE', false, $3, $4)
         RETURNING id`,
        [invitation.email, passwordHash, input.firstName, input.lastName],
      );
      const newId = userInsert.rows[0]?.id;
      if (!newId) throw new Error("user insert returned no id");
      userId = newId;

      await client.query(
        `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [userId, invitation.roleId],
      );

      await repo.markUsed(client, invitation.id);

      const permRows = await client.query<{ code: string }>(
        `SELECT DISTINCT p.code
         FROM user_roles ur
         JOIN role_permissions rp ON rp.role_id = ur.role_id
         JOIN permissions p ON p.id = rp.permission_id
         WHERE ur.user_id = $1`,
        [userId],
      );
      permissions = permRows.rows.map((r) => r.code);

      refreshToken = signRefreshToken({
        userId,
        familyId,
        jti,
        tokenVersion: 0,
      });
      refreshExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);
      await createRefreshToken(client, {
        userId,
        tokenHash: hashToken(refreshToken),
        familyId,
        expiresAt: refreshExpiresAt,
        userAgent: input.userAgent ?? null,
        ip: input.ip ?? null,
      });
    });

    const accessToken = signAccessToken({
      userId,
      permissions,
      mustChangePassword: false,
      tokenVersion: 0,
    });

    await sendWelcomeEmail(invitation.email);

    const user = await usersService.findById(userId);
    if (!user) throw notFoundError("User not found after accept");

    try {
      await notificationsService.sendToUser(userId, {
        title: "Welcome to Ingenio",
        body: `Hi ${input.firstName}, your account is ready.`,
        data: { kind: "welcome" },
      });
    } catch (err) {
      logger.warn({ err, userId }, "welcome notification failed");
    }

    return { tokens: { accessToken, refreshToken }, user };
  },

  async listPending(): Promise<InvitationDto[]> {
    return repo.listPending();
  },
};
