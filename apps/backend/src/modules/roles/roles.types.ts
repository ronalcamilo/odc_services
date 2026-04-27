export interface PermissionDto {
  id: string;
  code: string;
  description: string | null;
  createdAt: Date;
}

export interface RoleDto {
  id: string;
  name: string;
  description: string | null;
  permissions: PermissionDto[];
  createdAt: Date;
}
