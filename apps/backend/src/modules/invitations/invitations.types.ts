export interface InvitationRow {
  id: string;
  email: string;
  token: string;
  roleId: string;
  expiresAt: Date;
  usedAt: Date | null;
  invitedById: string | null;
  createdAt: Date;
}

export interface InvitationDto {
  id: string;
  email: string;
  expiresAt: Date;
  usedAt: Date | null;
  roleName: string;
  invitedByEmail: string | null;
  createdAt: Date;
}
