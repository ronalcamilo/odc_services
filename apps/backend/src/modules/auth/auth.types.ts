export interface UserAuthRow {
  id: string;
  email: string;
  passwordHash: string;
  status: string;
  mustChangePassword: boolean;
  tokenVersion: number;
  firstName: string | null;
  lastName: string | null;
}

export interface RefreshTokenRow {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
  userAgent: string | null;
  ip: string | null;
  createdAt: Date;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface SessionContext {
  userAgent?: string | null;
  ip?: string | null;
}
