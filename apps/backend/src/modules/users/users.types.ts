export interface UserDto {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  mustChangePassword: boolean;
  roles: string[];
  permissions: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UsersFilter {
  search?: string;
  role?: string;
  status?: string;
}

export interface ListUsersArgs {
  filter?: UsersFilter;
  page: number;
  limit: number;
}

export interface ListUsersResult {
  items: UserDto[];
  total: number;
  page: number;
  limit: number;
}

export interface UpdateUserPatch {
  firstName?: string | null;
  lastName?: string | null;
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  firstName?: string | null;
  lastName?: string | null;
  status?: "ACTIVE" | "INACTIVE" | "PENDING";
  mustChangePassword?: boolean;
}
