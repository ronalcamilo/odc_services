import { randomUUID } from "node:crypto";

import { env } from "../../config/env.js";
import { withTransaction } from "../../db/transaction.js";
import { authenticationError, notFoundError, tooManyRequestsError } from "../../graphql/errors.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../../lib/jwt.js";
import { logger } from "../../lib/logger.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { resetThrottle, tryConsume } from "../../lib/throttle.js";
import { hashToken } from "../../lib/tokens.js";
import { usersService, type UserDto } from "../users/users.service.js";

import * as repo from "./auth.repository.js";
import type { SessionContext, Tokens } from "./auth.types.js";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface LoginInput extends SessionContext {
  email: string;
  password: string;
}

export interface LoginResult {
  tokens: Tokens;
  user: UserDto;
}

async function issueTokens(args: {
  userId: string;
  permissions: string[];
  mustChangePassword: boolean;
  tokenVersion: number;
  familyId: string;
  session: SessionContext;
}): Promise<Tokens> {
  const jti = randomUUID();
  const refreshToken = signRefreshToken({
    userId: args.userId,
    familyId: args.familyId,
    jti,
    tokenVersion: args.tokenVersion,
  });
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await withTransaction(async (client) => {
    await repo.createRefreshToken(client, {
      userId: args.userId,
      tokenHash,
      familyId: args.familyId,
      expiresAt,
      userAgent: args.session.userAgent ?? null,
      ip: args.session.ip ?? null,
    });
  });

  const accessToken = signAccessToken({
    userId: args.userId,
    permissions: args.permissions,
    mustChangePassword: args.mustChangePassword,
    tokenVersion: args.tokenVersion,
  });

  return { accessToken, refreshToken };
}

function loginThrottleKey(args: { ip?: string | null; email: string }): string {
  return `login:${args.ip ?? "unknown"}:${args.email.toLowerCase()}`;
}

export function clearLoginThrottle(args: { ip?: string | null; email: string }): void {
  resetThrottle(loginThrottleKey(args));
}

export const authService = {
  async login(input: LoginInput): Promise<LoginResult> {
    const throttleKey = loginThrottleKey({ ip: input.ip, email: input.email });
    if (!tryConsume(throttleKey, env.RATE_LIMIT_LOGIN_MAX, env.RATE_LIMIT_LOGIN_WINDOW_MS)) {
      logger.warn({ email: input.email, ip: input.ip ?? null }, "login throttle exhausted");
      throw tooManyRequestsError("Too many login attempts. Try again later.");
    }

    const auth = await repo.findUserAuthByEmail(input.email);
    if (!auth || auth.status !== "ACTIVE") {
      throw authenticationError("Invalid credentials");
    }
    const ok = await verifyPassword(auth.passwordHash, input.password);
    if (!ok) throw authenticationError("Invalid credentials");

    const permissions = await repo.getUserPermissions(auth.id);
    const tokens = await issueTokens({
      userId: auth.id,
      permissions,
      mustChangePassword: auth.mustChangePassword,
      tokenVersion: auth.tokenVersion,
      familyId: randomUUID(),
      session: { userAgent: input.userAgent, ip: input.ip },
    });

    const user = await usersService.findById(auth.id);
    if (!user) throw notFoundError("User not found after login");

    clearLoginThrottle({ ip: input.ip, email: input.email });

    return { tokens, user };
  },

  async refreshAccessToken(args: {
    refreshToken: string;
    userAgent?: string | null;
    ip?: string | null;
  }): Promise<Tokens> {
    let payload;
    try {
      payload = verifyRefreshToken(args.refreshToken);
    } catch {
      throw authenticationError("Invalid refresh token");
    }

    const tokenHash = hashToken(args.refreshToken);
    const row = await repo.findRefreshTokenByHash(tokenHash);
    if (!row) throw authenticationError("Invalid refresh token");

    if (row.revokedAt !== null) {
      await withTransaction(async (client) => {
        await repo.revokeRefreshTokenFamily(client, row.familyId);
        await repo.bumpUserTokenVersion(client, row.userId);
      });
      logger.warn({ userId: row.userId, familyId: row.familyId }, "refresh token reuse detected");
      throw authenticationError("Refresh token reuse detected");
    }

    if (row.expiresAt.getTime() < Date.now()) {
      throw authenticationError("Refresh token expired");
    }

    const auth = await repo.findUserAuthById(row.userId);
    if (!auth || auth.status !== "ACTIVE") {
      throw authenticationError("User not active");
    }
    if (auth.tokenVersion !== payload.tokenVersion) {
      throw authenticationError("Token version mismatch");
    }

    const permissions = await repo.getUserPermissions(auth.id);
    const newJti = randomUUID();
    const newRefresh = signRefreshToken({
      userId: auth.id,
      familyId: row.familyId,
      jti: newJti,
      tokenVersion: auth.tokenVersion,
    });
    const newRefreshHash = hashToken(newRefresh);
    const newExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);

    await withTransaction(async (client) => {
      const created = await repo.createRefreshToken(client, {
        userId: auth.id,
        tokenHash: newRefreshHash,
        familyId: row.familyId,
        expiresAt: newExpiresAt,
        userAgent: args.userAgent ?? null,
        ip: args.ip ?? null,
      });
      await repo.markRefreshTokenReplaced(client, row.id, created.id);
    });

    const accessToken = signAccessToken({
      userId: auth.id,
      permissions,
      mustChangePassword: auth.mustChangePassword,
      tokenVersion: auth.tokenVersion,
    });

    return { accessToken, refreshToken: newRefresh };
  },

  async logout(args: { refreshToken: string }): Promise<boolean> {
    const tokenHash = hashToken(args.refreshToken);
    const row = await repo.findRefreshTokenByHash(tokenHash);
    if (!row) return true;
    await withTransaction(async (client) => {
      await repo.revokeRefreshTokenFamily(client, row.familyId);
    });
    return true;
  },

  async logoutAll(args: { userId: string }): Promise<boolean> {
    await withTransaction(async (client) => {
      await repo.bumpUserTokenVersion(client, args.userId);
      await repo.revokeAllUserRefreshTokens(client, args.userId);
    });
    return true;
  },

  async changePassword(args: {
    userId: string;
    currentPassword: string;
    newPassword: string;
  }): Promise<boolean> {
    const auth = await repo.findUserAuthById(args.userId);
    if (!auth) throw notFoundError("User not found");
    const ok = await verifyPassword(auth.passwordHash, args.currentPassword);
    if (!ok) throw authenticationError("Invalid current password");

    const newHash = await hashPassword(args.newPassword);
    await withTransaction(async (client) => {
      await repo.updateUserPassword(client, args.userId, newHash);
      await repo.bumpUserTokenVersion(client, args.userId);
      await repo.revokeAllUserRefreshTokens(client, args.userId);
    });
    return true;
  },
};
