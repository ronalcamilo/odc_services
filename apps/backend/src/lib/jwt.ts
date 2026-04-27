import jwt, { type SignOptions } from "jsonwebtoken";

import { env } from "../config/env.js";

export interface AccessTokenPayload {
  userId: string;
  permissions: string[];
  mustChangePassword: boolean;
  tokenVersion: number;
}

export interface RefreshTokenPayload {
  userId: string;
  familyId: string;
  jti: string;
  tokenVersion: number;
}

const ACCESS_OPTS: SignOptions = {
  algorithm: "HS256",
  expiresIn: env.JWT_ACCESS_TTL as SignOptions["expiresIn"],
};

const REFRESH_OPTS: SignOptions = {
  algorithm: "HS256",
  expiresIn: env.JWT_REFRESH_TTL as SignOptions["expiresIn"],
};

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, ACCESS_OPTS);
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, REFRESH_OPTS);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ["HS256"],
  });
  if (typeof decoded === "string") {
    throw new Error("Invalid access token payload");
  }
  return {
    userId: String(decoded.userId),
    permissions: Array.isArray(decoded.permissions) ? (decoded.permissions as string[]) : [],
    mustChangePassword: Boolean(decoded.mustChangePassword),
    tokenVersion: Number(decoded.tokenVersion ?? 0),
  };
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
    algorithms: ["HS256"],
  });
  if (typeof decoded === "string") {
    throw new Error("Invalid refresh token payload");
  }
  return {
    userId: String(decoded.userId),
    familyId: String(decoded.familyId),
    jti: String(decoded.jti),
    tokenVersion: Number(decoded.tokenVersion ?? 0),
  };
}
