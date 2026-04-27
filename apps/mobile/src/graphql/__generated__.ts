/* eslint-disable */
// @ts-nocheck
// AUTO-GENERATED — do not edit.
// Shim for the TypedDocumentString constructor that typescript-react-query@7
// emits but does not import. Wraps the operation string for runtime coercion.
class TypedDocumentString {
  constructor(value) {
    this.__meta__ = value;
    this.value = value;
  }
  toString() {
    return this.value;
  }
}
import { useMutation, useQuery, UseMutationOptions, UseQueryOptions } from "@tanstack/react-query";
import { gqlFetcher } from "@/lib/gqlFetcher";
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = {
  [_ in K]?: never;
};
export type Incremental<T> =
  | T
  | { [P in keyof T]?: P extends " $fragmentName" | "__typename" ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  DateTime: { input: string; output: string };
};

export type AcceptInvitationInput = {
  firstName: Scalars["String"]["input"];
  lastName: Scalars["String"]["input"];
  password: Scalars["String"]["input"];
  token: Scalars["String"]["input"];
};

export type AuthPayload = {
  __typename?: "AuthPayload";
  tokens: Tokens;
  user: User;
};

export type ChangePasswordInput = {
  currentPassword: Scalars["String"]["input"];
  newPassword: Scalars["String"]["input"];
};

export type CreateRoleInput = {
  description?: InputMaybe<Scalars["String"]["input"]>;
  name: Scalars["String"]["input"];
};

export enum DevicePlatform {
  Android = "android",
  Ios = "ios",
  Web = "web",
}

export type Invitation = {
  __typename?: "Invitation";
  createdAt: Scalars["DateTime"]["output"];
  email: Scalars["String"]["output"];
  expiresAt: Scalars["DateTime"]["output"];
  id: Scalars["ID"]["output"];
  invitedByEmail?: Maybe<Scalars["String"]["output"]>;
  roleName: Scalars["String"]["output"];
  usedAt?: Maybe<Scalars["DateTime"]["output"]>;
};

export type InviteUserInput = {
  email: Scalars["String"]["input"];
  roleId: Scalars["ID"]["input"];
};

export type LoginInput = {
  email: Scalars["String"]["input"];
  password: Scalars["String"]["input"];
};

export type Mutation = {
  __typename?: "Mutation";
  _empty?: Maybe<Scalars["String"]["output"]>;
  acceptInvitation: AuthPayload;
  assignPermissionToRole: Scalars["Boolean"]["output"];
  assignRoleToUser: Scalars["Boolean"]["output"];
  changePassword: Scalars["Boolean"]["output"];
  createRole: Role;
  deactivateUser: Scalars["Boolean"]["output"];
  deleteRole: Scalars["Boolean"]["output"];
  inviteUser: Invitation;
  login: AuthPayload;
  logout: Scalars["Boolean"]["output"];
  logoutAll: Scalars["Boolean"]["output"];
  refreshToken: Tokens;
  registerDeviceToken: Scalars["Boolean"]["output"];
  requestPasswordReset: Scalars["Boolean"]["output"];
  resetPassword: Scalars["Boolean"]["output"];
  revokePermissionFromRole: Scalars["Boolean"]["output"];
  revokeRoleFromUser: Scalars["Boolean"]["output"];
  unregisterDeviceToken: Scalars["Boolean"]["output"];
  updateRole: Role;
  updateUser: User;
};

export type MutationAcceptInvitationArgs = {
  input: AcceptInvitationInput;
};

export type MutationAssignPermissionToRoleArgs = {
  permissionId: Scalars["ID"]["input"];
  roleId: Scalars["ID"]["input"];
};

export type MutationAssignRoleToUserArgs = {
  roleId: Scalars["ID"]["input"];
  userId: Scalars["ID"]["input"];
};

export type MutationChangePasswordArgs = {
  input: ChangePasswordInput;
};

export type MutationCreateRoleArgs = {
  input: CreateRoleInput;
};

export type MutationDeactivateUserArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationDeleteRoleArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationInviteUserArgs = {
  input: InviteUserInput;
};

export type MutationLoginArgs = {
  input: LoginInput;
};

export type MutationLogoutArgs = {
  refreshToken: Scalars["String"]["input"];
};

export type MutationRefreshTokenArgs = {
  refreshToken: Scalars["String"]["input"];
};

export type MutationRegisterDeviceTokenArgs = {
  platform: DevicePlatform;
  token: Scalars["String"]["input"];
};

export type MutationRequestPasswordResetArgs = {
  email: Scalars["String"]["input"];
};

export type MutationResetPasswordArgs = {
  newPassword: Scalars["String"]["input"];
  token: Scalars["String"]["input"];
};

export type MutationRevokePermissionFromRoleArgs = {
  permissionId: Scalars["ID"]["input"];
  roleId: Scalars["ID"]["input"];
};

export type MutationRevokeRoleFromUserArgs = {
  roleId: Scalars["ID"]["input"];
  userId: Scalars["ID"]["input"];
};

export type MutationUnregisterDeviceTokenArgs = {
  token: Scalars["String"]["input"];
};

export type MutationUpdateRoleArgs = {
  id: Scalars["ID"]["input"];
  input: UpdateRoleInput;
};

export type MutationUpdateUserArgs = {
  id: Scalars["ID"]["input"];
  input: UpdateUserInput;
};

export type Permission = {
  __typename?: "Permission";
  code: Scalars["String"]["output"];
  createdAt: Scalars["DateTime"]["output"];
  description?: Maybe<Scalars["String"]["output"]>;
  id: Scalars["ID"]["output"];
};

export type Query = {
  __typename?: "Query";
  _empty?: Maybe<Scalars["String"]["output"]>;
  me?: Maybe<User>;
  pendingInvitations: Array<Invitation>;
  permissions: Array<Permission>;
  role?: Maybe<Role>;
  roles: Array<Role>;
  user?: Maybe<User>;
  users: UsersConnection;
};

export type QueryRoleArgs = {
  id: Scalars["ID"]["input"];
};

export type QueryUserArgs = {
  id: Scalars["ID"]["input"];
};

export type QueryUsersArgs = {
  filter?: InputMaybe<UsersFilter>;
  limit?: InputMaybe<Scalars["Int"]["input"]>;
  page?: InputMaybe<Scalars["Int"]["input"]>;
};

export type Role = {
  __typename?: "Role";
  createdAt: Scalars["DateTime"]["output"];
  description?: Maybe<Scalars["String"]["output"]>;
  id: Scalars["ID"]["output"];
  name: Scalars["String"]["output"];
  permissions: Array<Permission>;
};

export type Tokens = {
  __typename?: "Tokens";
  accessToken: Scalars["String"]["output"];
  refreshToken: Scalars["String"]["output"];
};

export type UpdateRoleInput = {
  description?: InputMaybe<Scalars["String"]["input"]>;
};

export type UpdateUserInput = {
  firstName?: InputMaybe<Scalars["String"]["input"]>;
  lastName?: InputMaybe<Scalars["String"]["input"]>;
};

export type User = {
  __typename?: "User";
  createdAt: Scalars["DateTime"]["output"];
  email: Scalars["String"]["output"];
  firstName?: Maybe<Scalars["String"]["output"]>;
  id: Scalars["ID"]["output"];
  lastName?: Maybe<Scalars["String"]["output"]>;
  mustChangePassword: Scalars["Boolean"]["output"];
  permissions: Array<Scalars["String"]["output"]>;
  roles: Array<Scalars["String"]["output"]>;
  status: Scalars["String"]["output"];
  updatedAt: Scalars["DateTime"]["output"];
};

export type UsersConnection = {
  __typename?: "UsersConnection";
  items: Array<User>;
  limit: Scalars["Int"]["output"];
  page: Scalars["Int"]["output"];
  total: Scalars["Int"]["output"];
};

export type UsersFilter = {
  role?: InputMaybe<Scalars["String"]["input"]>;
  search?: InputMaybe<Scalars["String"]["input"]>;
  status?: InputMaybe<Scalars["String"]["input"]>;
};

export type LoginMutationVariables = Exact<{
  input: LoginInput;
}>;

export type LoginMutation = {
  __typename?: "Mutation";
  login: {
    __typename?: "AuthPayload";
    tokens: { __typename?: "Tokens"; accessToken: string; refreshToken: string };
    user: {
      __typename?: "User";
      id: string;
      email: string;
      firstName?: string | null;
      lastName?: string | null;
      status: string;
      mustChangePassword: boolean;
      roles: Array<string>;
      permissions: Array<string>;
      createdAt: string;
      updatedAt: string;
    };
  };
};

export type RefreshTokenMutationVariables = Exact<{
  refreshToken: Scalars["String"]["input"];
}>;

export type RefreshTokenMutation = {
  __typename?: "Mutation";
  refreshToken: { __typename?: "Tokens"; accessToken: string; refreshToken: string };
};

export type LogoutMutationVariables = Exact<{
  refreshToken: Scalars["String"]["input"];
}>;

export type LogoutMutation = { __typename?: "Mutation"; logout: boolean };

export type LogoutAllMutationVariables = Exact<{ [key: string]: never }>;

export type LogoutAllMutation = { __typename?: "Mutation"; logoutAll: boolean };

export type ChangePasswordMutationVariables = Exact<{
  input: ChangePasswordInput;
}>;

export type ChangePasswordMutation = { __typename?: "Mutation"; changePassword: boolean };

export type MeQueryVariables = Exact<{ [key: string]: never }>;

export type MeQuery = {
  __typename?: "Query";
  me?: {
    __typename?: "User";
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    status: string;
    mustChangePassword: boolean;
    roles: Array<string>;
    permissions: Array<string>;
    createdAt: string;
    updatedAt: string;
  } | null;
};

export type PendingInvitationsQueryVariables = Exact<{ [key: string]: never }>;

export type PendingInvitationsQuery = {
  __typename?: "Query";
  pendingInvitations: Array<{
    __typename?: "Invitation";
    id: string;
    email: string;
    expiresAt: string;
    usedAt?: string | null;
    roleName: string;
    invitedByEmail?: string | null;
    createdAt: string;
  }>;
};

export type InviteUserMutationVariables = Exact<{
  input: InviteUserInput;
}>;

export type InviteUserMutation = {
  __typename?: "Mutation";
  inviteUser: {
    __typename?: "Invitation";
    id: string;
    email: string;
    expiresAt: string;
    roleName: string;
  };
};

export type AcceptInvitationMutationVariables = Exact<{
  input: AcceptInvitationInput;
}>;

export type AcceptInvitationMutation = {
  __typename?: "Mutation";
  acceptInvitation: {
    __typename?: "AuthPayload";
    tokens: { __typename?: "Tokens"; accessToken: string; refreshToken: string };
    user: {
      __typename?: "User";
      id: string;
      email: string;
      firstName?: string | null;
      lastName?: string | null;
      status: string;
      mustChangePassword: boolean;
      roles: Array<string>;
      permissions: Array<string>;
      createdAt: string;
      updatedAt: string;
    };
  };
};

export type RegisterDeviceTokenMutationVariables = Exact<{
  token: Scalars["String"]["input"];
  platform: DevicePlatform;
}>;

export type RegisterDeviceTokenMutation = { __typename?: "Mutation"; registerDeviceToken: boolean };

export type UnregisterDeviceTokenMutationVariables = Exact<{
  token: Scalars["String"]["input"];
}>;

export type UnregisterDeviceTokenMutation = {
  __typename?: "Mutation";
  unregisterDeviceToken: boolean;
};

export type RequestPasswordResetMutationVariables = Exact<{
  email: Scalars["String"]["input"];
}>;

export type RequestPasswordResetMutation = {
  __typename?: "Mutation";
  requestPasswordReset: boolean;
};

export type ResetPasswordMutationVariables = Exact<{
  token: Scalars["String"]["input"];
  newPassword: Scalars["String"]["input"];
}>;

export type ResetPasswordMutation = { __typename?: "Mutation"; resetPassword: boolean };

export type RolesQueryVariables = Exact<{ [key: string]: never }>;

export type RolesQuery = {
  __typename?: "Query";
  roles: Array<{
    __typename?: "Role";
    id: string;
    name: string;
    description?: string | null;
    createdAt: string;
    permissions: Array<{
      __typename?: "Permission";
      id: string;
      code: string;
      description?: string | null;
    }>;
  }>;
};

export type PermissionsQueryVariables = Exact<{ [key: string]: never }>;

export type PermissionsQuery = {
  __typename?: "Query";
  permissions: Array<{
    __typename?: "Permission";
    id: string;
    code: string;
    description?: string | null;
  }>;
};

export type CreateRoleMutationVariables = Exact<{
  input: CreateRoleInput;
}>;

export type CreateRoleMutation = {
  __typename?: "Mutation";
  createRole: { __typename?: "Role"; id: string; name: string; description?: string | null };
};

export type UpdateRoleMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
  input: UpdateRoleInput;
}>;

export type UpdateRoleMutation = {
  __typename?: "Mutation";
  updateRole: { __typename?: "Role"; id: string; name: string; description?: string | null };
};

export type DeleteRoleMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type DeleteRoleMutation = { __typename?: "Mutation"; deleteRole: boolean };

export type AssignRoleToUserMutationVariables = Exact<{
  userId: Scalars["ID"]["input"];
  roleId: Scalars["ID"]["input"];
}>;

export type AssignRoleToUserMutation = { __typename?: "Mutation"; assignRoleToUser: boolean };

export type RevokeRoleFromUserMutationVariables = Exact<{
  userId: Scalars["ID"]["input"];
  roleId: Scalars["ID"]["input"];
}>;

export type RevokeRoleFromUserMutation = { __typename?: "Mutation"; revokeRoleFromUser: boolean };

export type AssignPermissionToRoleMutationVariables = Exact<{
  roleId: Scalars["ID"]["input"];
  permissionId: Scalars["ID"]["input"];
}>;

export type AssignPermissionToRoleMutation = {
  __typename?: "Mutation";
  assignPermissionToRole: boolean;
};

export type RevokePermissionFromRoleMutationVariables = Exact<{
  roleId: Scalars["ID"]["input"];
  permissionId: Scalars["ID"]["input"];
}>;

export type RevokePermissionFromRoleMutation = {
  __typename?: "Mutation";
  revokePermissionFromRole: boolean;
};

export type UsersQueryVariables = Exact<{
  filter?: InputMaybe<UsersFilter>;
  page?: InputMaybe<Scalars["Int"]["input"]>;
  limit?: InputMaybe<Scalars["Int"]["input"]>;
}>;

export type UsersQuery = {
  __typename?: "Query";
  users: {
    __typename?: "UsersConnection";
    total: number;
    page: number;
    limit: number;
    items: Array<{
      __typename?: "User";
      id: string;
      email: string;
      firstName?: string | null;
      lastName?: string | null;
      status: string;
      mustChangePassword: boolean;
      roles: Array<string>;
      permissions: Array<string>;
      createdAt: string;
      updatedAt: string;
    }>;
  };
};

export type UserQueryVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type UserQuery = {
  __typename?: "Query";
  user?: {
    __typename?: "User";
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    status: string;
    mustChangePassword: boolean;
    roles: Array<string>;
    permissions: Array<string>;
    createdAt: string;
    updatedAt: string;
  } | null;
};

export type UpdateUserMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
  input: UpdateUserInput;
}>;

export type UpdateUserMutation = {
  __typename?: "Mutation";
  updateUser: {
    __typename?: "User";
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    status: string;
  };
};

export type DeactivateUserMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type DeactivateUserMutation = { __typename?: "Mutation"; deactivateUser: boolean };

export const LoginDocument = new TypedDocumentString(`
    mutation Login($input: LoginInput!) {
  login(input: $input) {
    tokens {
      accessToken
      refreshToken
    }
    user {
      id
      email
      firstName
      lastName
      status
      mustChangePassword
      roles
      permissions
      createdAt
      updatedAt
    }
  }
}
    `);

export const useLoginMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<LoginMutation, TError, LoginMutationVariables, TContext>,
) => {
  return useMutation<LoginMutation, TError, LoginMutationVariables, TContext>({
    mutationKey: ["Login"],
    mutationFn: (variables?: LoginMutationVariables) =>
      gqlFetcher<LoginMutation, LoginMutationVariables>(LoginDocument, variables)(),
    ...options,
  });
};

useLoginMutation.fetcher = (variables: LoginMutationVariables, options?: RequestInit["headers"]) =>
  gqlFetcher<LoginMutation, LoginMutationVariables>(LoginDocument, variables, options);

export const RefreshTokenDocument = new TypedDocumentString(`
    mutation RefreshToken($refreshToken: String!) {
  refreshToken(refreshToken: $refreshToken) {
    accessToken
    refreshToken
  }
}
    `);

export const useRefreshTokenMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    RefreshTokenMutation,
    TError,
    RefreshTokenMutationVariables,
    TContext
  >,
) => {
  return useMutation<RefreshTokenMutation, TError, RefreshTokenMutationVariables, TContext>({
    mutationKey: ["RefreshToken"],
    mutationFn: (variables?: RefreshTokenMutationVariables) =>
      gqlFetcher<RefreshTokenMutation, RefreshTokenMutationVariables>(
        RefreshTokenDocument,
        variables,
      )(),
    ...options,
  });
};

useRefreshTokenMutation.fetcher = (
  variables: RefreshTokenMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<RefreshTokenMutation, RefreshTokenMutationVariables>(
    RefreshTokenDocument,
    variables,
    options,
  );

export const LogoutDocument = new TypedDocumentString(`
    mutation Logout($refreshToken: String!) {
  logout(refreshToken: $refreshToken)
}
    `);

export const useLogoutMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<LogoutMutation, TError, LogoutMutationVariables, TContext>,
) => {
  return useMutation<LogoutMutation, TError, LogoutMutationVariables, TContext>({
    mutationKey: ["Logout"],
    mutationFn: (variables?: LogoutMutationVariables) =>
      gqlFetcher<LogoutMutation, LogoutMutationVariables>(LogoutDocument, variables)(),
    ...options,
  });
};

useLogoutMutation.fetcher = (
  variables: LogoutMutationVariables,
  options?: RequestInit["headers"],
) => gqlFetcher<LogoutMutation, LogoutMutationVariables>(LogoutDocument, variables, options);

export const LogoutAllDocument = new TypedDocumentString(`
    mutation LogoutAll {
  logoutAll
}
    `);

export const useLogoutAllMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<LogoutAllMutation, TError, LogoutAllMutationVariables, TContext>,
) => {
  return useMutation<LogoutAllMutation, TError, LogoutAllMutationVariables, TContext>({
    mutationKey: ["LogoutAll"],
    mutationFn: (variables?: LogoutAllMutationVariables) =>
      gqlFetcher<LogoutAllMutation, LogoutAllMutationVariables>(LogoutAllDocument, variables)(),
    ...options,
  });
};

useLogoutAllMutation.fetcher = (
  variables?: LogoutAllMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<LogoutAllMutation, LogoutAllMutationVariables>(LogoutAllDocument, variables, options);

export const ChangePasswordDocument = new TypedDocumentString(`
    mutation ChangePassword($input: ChangePasswordInput!) {
  changePassword(input: $input)
}
    `);

export const useChangePasswordMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    ChangePasswordMutation,
    TError,
    ChangePasswordMutationVariables,
    TContext
  >,
) => {
  return useMutation<ChangePasswordMutation, TError, ChangePasswordMutationVariables, TContext>({
    mutationKey: ["ChangePassword"],
    mutationFn: (variables?: ChangePasswordMutationVariables) =>
      gqlFetcher<ChangePasswordMutation, ChangePasswordMutationVariables>(
        ChangePasswordDocument,
        variables,
      )(),
    ...options,
  });
};

useChangePasswordMutation.fetcher = (
  variables: ChangePasswordMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<ChangePasswordMutation, ChangePasswordMutationVariables>(
    ChangePasswordDocument,
    variables,
    options,
  );

export const MeDocument = new TypedDocumentString(`
    query Me {
  me {
    id
    email
    firstName
    lastName
    status
    mustChangePassword
    roles
    permissions
    createdAt
    updatedAt
  }
}
    `);

export const useMeQuery = <TData = MeQuery, TError = unknown>(
  variables?: MeQueryVariables,
  options?: Omit<UseQueryOptions<MeQuery, TError, TData>, "queryKey"> & {
    queryKey?: UseQueryOptions<MeQuery, TError, TData>["queryKey"];
  },
) => {
  return useQuery<MeQuery, TError, TData>({
    queryKey: variables === undefined ? ["Me"] : ["Me", variables],
    queryFn: gqlFetcher<MeQuery, MeQueryVariables>(MeDocument, variables),
    ...options,
  });
};

useMeQuery.getKey = (variables?: MeQueryVariables) =>
  variables === undefined ? ["Me"] : ["Me", variables];

useMeQuery.fetcher = (variables?: MeQueryVariables, options?: RequestInit["headers"]) =>
  gqlFetcher<MeQuery, MeQueryVariables>(MeDocument, variables, options);

export const PendingInvitationsDocument = new TypedDocumentString(`
    query PendingInvitations {
  pendingInvitations {
    id
    email
    expiresAt
    usedAt
    roleName
    invitedByEmail
    createdAt
  }
}
    `);

export const usePendingInvitationsQuery = <TData = PendingInvitationsQuery, TError = unknown>(
  variables?: PendingInvitationsQueryVariables,
  options?: Omit<UseQueryOptions<PendingInvitationsQuery, TError, TData>, "queryKey"> & {
    queryKey?: UseQueryOptions<PendingInvitationsQuery, TError, TData>["queryKey"];
  },
) => {
  return useQuery<PendingInvitationsQuery, TError, TData>({
    queryKey: variables === undefined ? ["PendingInvitations"] : ["PendingInvitations", variables],
    queryFn: gqlFetcher<PendingInvitationsQuery, PendingInvitationsQueryVariables>(
      PendingInvitationsDocument,
      variables,
    ),
    ...options,
  });
};

usePendingInvitationsQuery.getKey = (variables?: PendingInvitationsQueryVariables) =>
  variables === undefined ? ["PendingInvitations"] : ["PendingInvitations", variables];

usePendingInvitationsQuery.fetcher = (
  variables?: PendingInvitationsQueryVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<PendingInvitationsQuery, PendingInvitationsQueryVariables>(
    PendingInvitationsDocument,
    variables,
    options,
  );

export const InviteUserDocument = new TypedDocumentString(`
    mutation InviteUser($input: InviteUserInput!) {
  inviteUser(input: $input) {
    id
    email
    expiresAt
    roleName
  }
}
    `);

export const useInviteUserMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<InviteUserMutation, TError, InviteUserMutationVariables, TContext>,
) => {
  return useMutation<InviteUserMutation, TError, InviteUserMutationVariables, TContext>({
    mutationKey: ["InviteUser"],
    mutationFn: (variables?: InviteUserMutationVariables) =>
      gqlFetcher<InviteUserMutation, InviteUserMutationVariables>(InviteUserDocument, variables)(),
    ...options,
  });
};

useInviteUserMutation.fetcher = (
  variables: InviteUserMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<InviteUserMutation, InviteUserMutationVariables>(
    InviteUserDocument,
    variables,
    options,
  );

export const AcceptInvitationDocument = new TypedDocumentString(`
    mutation AcceptInvitation($input: AcceptInvitationInput!) {
  acceptInvitation(input: $input) {
    tokens {
      accessToken
      refreshToken
    }
    user {
      id
      email
      firstName
      lastName
      status
      mustChangePassword
      roles
      permissions
      createdAt
      updatedAt
    }
  }
}
    `);

export const useAcceptInvitationMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    AcceptInvitationMutation,
    TError,
    AcceptInvitationMutationVariables,
    TContext
  >,
) => {
  return useMutation<AcceptInvitationMutation, TError, AcceptInvitationMutationVariables, TContext>(
    {
      mutationKey: ["AcceptInvitation"],
      mutationFn: (variables?: AcceptInvitationMutationVariables) =>
        gqlFetcher<AcceptInvitationMutation, AcceptInvitationMutationVariables>(
          AcceptInvitationDocument,
          variables,
        )(),
      ...options,
    },
  );
};

useAcceptInvitationMutation.fetcher = (
  variables: AcceptInvitationMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<AcceptInvitationMutation, AcceptInvitationMutationVariables>(
    AcceptInvitationDocument,
    variables,
    options,
  );

export const RegisterDeviceTokenDocument = new TypedDocumentString(`
    mutation RegisterDeviceToken($token: String!, $platform: DevicePlatform!) {
  registerDeviceToken(token: $token, platform: $platform)
}
    `);

export const useRegisterDeviceTokenMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    RegisterDeviceTokenMutation,
    TError,
    RegisterDeviceTokenMutationVariables,
    TContext
  >,
) => {
  return useMutation<
    RegisterDeviceTokenMutation,
    TError,
    RegisterDeviceTokenMutationVariables,
    TContext
  >({
    mutationKey: ["RegisterDeviceToken"],
    mutationFn: (variables?: RegisterDeviceTokenMutationVariables) =>
      gqlFetcher<RegisterDeviceTokenMutation, RegisterDeviceTokenMutationVariables>(
        RegisterDeviceTokenDocument,
        variables,
      )(),
    ...options,
  });
};

useRegisterDeviceTokenMutation.fetcher = (
  variables: RegisterDeviceTokenMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<RegisterDeviceTokenMutation, RegisterDeviceTokenMutationVariables>(
    RegisterDeviceTokenDocument,
    variables,
    options,
  );

export const UnregisterDeviceTokenDocument = new TypedDocumentString(`
    mutation UnregisterDeviceToken($token: String!) {
  unregisterDeviceToken(token: $token)
}
    `);

export const useUnregisterDeviceTokenMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    UnregisterDeviceTokenMutation,
    TError,
    UnregisterDeviceTokenMutationVariables,
    TContext
  >,
) => {
  return useMutation<
    UnregisterDeviceTokenMutation,
    TError,
    UnregisterDeviceTokenMutationVariables,
    TContext
  >({
    mutationKey: ["UnregisterDeviceToken"],
    mutationFn: (variables?: UnregisterDeviceTokenMutationVariables) =>
      gqlFetcher<UnregisterDeviceTokenMutation, UnregisterDeviceTokenMutationVariables>(
        UnregisterDeviceTokenDocument,
        variables,
      )(),
    ...options,
  });
};

useUnregisterDeviceTokenMutation.fetcher = (
  variables: UnregisterDeviceTokenMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<UnregisterDeviceTokenMutation, UnregisterDeviceTokenMutationVariables>(
    UnregisterDeviceTokenDocument,
    variables,
    options,
  );

export const RequestPasswordResetDocument = new TypedDocumentString(`
    mutation RequestPasswordReset($email: String!) {
  requestPasswordReset(email: $email)
}
    `);

export const useRequestPasswordResetMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    RequestPasswordResetMutation,
    TError,
    RequestPasswordResetMutationVariables,
    TContext
  >,
) => {
  return useMutation<
    RequestPasswordResetMutation,
    TError,
    RequestPasswordResetMutationVariables,
    TContext
  >({
    mutationKey: ["RequestPasswordReset"],
    mutationFn: (variables?: RequestPasswordResetMutationVariables) =>
      gqlFetcher<RequestPasswordResetMutation, RequestPasswordResetMutationVariables>(
        RequestPasswordResetDocument,
        variables,
      )(),
    ...options,
  });
};

useRequestPasswordResetMutation.fetcher = (
  variables: RequestPasswordResetMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<RequestPasswordResetMutation, RequestPasswordResetMutationVariables>(
    RequestPasswordResetDocument,
    variables,
    options,
  );

export const ResetPasswordDocument = new TypedDocumentString(`
    mutation ResetPassword($token: String!, $newPassword: String!) {
  resetPassword(token: $token, newPassword: $newPassword)
}
    `);

export const useResetPasswordMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    ResetPasswordMutation,
    TError,
    ResetPasswordMutationVariables,
    TContext
  >,
) => {
  return useMutation<ResetPasswordMutation, TError, ResetPasswordMutationVariables, TContext>({
    mutationKey: ["ResetPassword"],
    mutationFn: (variables?: ResetPasswordMutationVariables) =>
      gqlFetcher<ResetPasswordMutation, ResetPasswordMutationVariables>(
        ResetPasswordDocument,
        variables,
      )(),
    ...options,
  });
};

useResetPasswordMutation.fetcher = (
  variables: ResetPasswordMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<ResetPasswordMutation, ResetPasswordMutationVariables>(
    ResetPasswordDocument,
    variables,
    options,
  );

export const RolesDocument = new TypedDocumentString(`
    query Roles {
  roles {
    id
    name
    description
    createdAt
    permissions {
      id
      code
      description
    }
  }
}
    `);

export const useRolesQuery = <TData = RolesQuery, TError = unknown>(
  variables?: RolesQueryVariables,
  options?: Omit<UseQueryOptions<RolesQuery, TError, TData>, "queryKey"> & {
    queryKey?: UseQueryOptions<RolesQuery, TError, TData>["queryKey"];
  },
) => {
  return useQuery<RolesQuery, TError, TData>({
    queryKey: variables === undefined ? ["Roles"] : ["Roles", variables],
    queryFn: gqlFetcher<RolesQuery, RolesQueryVariables>(RolesDocument, variables),
    ...options,
  });
};

useRolesQuery.getKey = (variables?: RolesQueryVariables) =>
  variables === undefined ? ["Roles"] : ["Roles", variables];

useRolesQuery.fetcher = (variables?: RolesQueryVariables, options?: RequestInit["headers"]) =>
  gqlFetcher<RolesQuery, RolesQueryVariables>(RolesDocument, variables, options);

export const PermissionsDocument = new TypedDocumentString(`
    query Permissions {
  permissions {
    id
    code
    description
  }
}
    `);

export const usePermissionsQuery = <TData = PermissionsQuery, TError = unknown>(
  variables?: PermissionsQueryVariables,
  options?: Omit<UseQueryOptions<PermissionsQuery, TError, TData>, "queryKey"> & {
    queryKey?: UseQueryOptions<PermissionsQuery, TError, TData>["queryKey"];
  },
) => {
  return useQuery<PermissionsQuery, TError, TData>({
    queryKey: variables === undefined ? ["Permissions"] : ["Permissions", variables],
    queryFn: gqlFetcher<PermissionsQuery, PermissionsQueryVariables>(
      PermissionsDocument,
      variables,
    ),
    ...options,
  });
};

usePermissionsQuery.getKey = (variables?: PermissionsQueryVariables) =>
  variables === undefined ? ["Permissions"] : ["Permissions", variables];

usePermissionsQuery.fetcher = (
  variables?: PermissionsQueryVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<PermissionsQuery, PermissionsQueryVariables>(PermissionsDocument, variables, options);

export const CreateRoleDocument = new TypedDocumentString(`
    mutation CreateRole($input: CreateRoleInput!) {
  createRole(input: $input) {
    id
    name
    description
  }
}
    `);

export const useCreateRoleMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<CreateRoleMutation, TError, CreateRoleMutationVariables, TContext>,
) => {
  return useMutation<CreateRoleMutation, TError, CreateRoleMutationVariables, TContext>({
    mutationKey: ["CreateRole"],
    mutationFn: (variables?: CreateRoleMutationVariables) =>
      gqlFetcher<CreateRoleMutation, CreateRoleMutationVariables>(CreateRoleDocument, variables)(),
    ...options,
  });
};

useCreateRoleMutation.fetcher = (
  variables: CreateRoleMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<CreateRoleMutation, CreateRoleMutationVariables>(
    CreateRoleDocument,
    variables,
    options,
  );

export const UpdateRoleDocument = new TypedDocumentString(`
    mutation UpdateRole($id: ID!, $input: UpdateRoleInput!) {
  updateRole(id: $id, input: $input) {
    id
    name
    description
  }
}
    `);

export const useUpdateRoleMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<UpdateRoleMutation, TError, UpdateRoleMutationVariables, TContext>,
) => {
  return useMutation<UpdateRoleMutation, TError, UpdateRoleMutationVariables, TContext>({
    mutationKey: ["UpdateRole"],
    mutationFn: (variables?: UpdateRoleMutationVariables) =>
      gqlFetcher<UpdateRoleMutation, UpdateRoleMutationVariables>(UpdateRoleDocument, variables)(),
    ...options,
  });
};

useUpdateRoleMutation.fetcher = (
  variables: UpdateRoleMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<UpdateRoleMutation, UpdateRoleMutationVariables>(
    UpdateRoleDocument,
    variables,
    options,
  );

export const DeleteRoleDocument = new TypedDocumentString(`
    mutation DeleteRole($id: ID!) {
  deleteRole(id: $id)
}
    `);

export const useDeleteRoleMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<DeleteRoleMutation, TError, DeleteRoleMutationVariables, TContext>,
) => {
  return useMutation<DeleteRoleMutation, TError, DeleteRoleMutationVariables, TContext>({
    mutationKey: ["DeleteRole"],
    mutationFn: (variables?: DeleteRoleMutationVariables) =>
      gqlFetcher<DeleteRoleMutation, DeleteRoleMutationVariables>(DeleteRoleDocument, variables)(),
    ...options,
  });
};

useDeleteRoleMutation.fetcher = (
  variables: DeleteRoleMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<DeleteRoleMutation, DeleteRoleMutationVariables>(
    DeleteRoleDocument,
    variables,
    options,
  );

export const AssignRoleToUserDocument = new TypedDocumentString(`
    mutation AssignRoleToUser($userId: ID!, $roleId: ID!) {
  assignRoleToUser(userId: $userId, roleId: $roleId)
}
    `);

export const useAssignRoleToUserMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    AssignRoleToUserMutation,
    TError,
    AssignRoleToUserMutationVariables,
    TContext
  >,
) => {
  return useMutation<AssignRoleToUserMutation, TError, AssignRoleToUserMutationVariables, TContext>(
    {
      mutationKey: ["AssignRoleToUser"],
      mutationFn: (variables?: AssignRoleToUserMutationVariables) =>
        gqlFetcher<AssignRoleToUserMutation, AssignRoleToUserMutationVariables>(
          AssignRoleToUserDocument,
          variables,
        )(),
      ...options,
    },
  );
};

useAssignRoleToUserMutation.fetcher = (
  variables: AssignRoleToUserMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<AssignRoleToUserMutation, AssignRoleToUserMutationVariables>(
    AssignRoleToUserDocument,
    variables,
    options,
  );

export const RevokeRoleFromUserDocument = new TypedDocumentString(`
    mutation RevokeRoleFromUser($userId: ID!, $roleId: ID!) {
  revokeRoleFromUser(userId: $userId, roleId: $roleId)
}
    `);

export const useRevokeRoleFromUserMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    RevokeRoleFromUserMutation,
    TError,
    RevokeRoleFromUserMutationVariables,
    TContext
  >,
) => {
  return useMutation<
    RevokeRoleFromUserMutation,
    TError,
    RevokeRoleFromUserMutationVariables,
    TContext
  >({
    mutationKey: ["RevokeRoleFromUser"],
    mutationFn: (variables?: RevokeRoleFromUserMutationVariables) =>
      gqlFetcher<RevokeRoleFromUserMutation, RevokeRoleFromUserMutationVariables>(
        RevokeRoleFromUserDocument,
        variables,
      )(),
    ...options,
  });
};

useRevokeRoleFromUserMutation.fetcher = (
  variables: RevokeRoleFromUserMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<RevokeRoleFromUserMutation, RevokeRoleFromUserMutationVariables>(
    RevokeRoleFromUserDocument,
    variables,
    options,
  );

export const AssignPermissionToRoleDocument = new TypedDocumentString(`
    mutation AssignPermissionToRole($roleId: ID!, $permissionId: ID!) {
  assignPermissionToRole(roleId: $roleId, permissionId: $permissionId)
}
    `);

export const useAssignPermissionToRoleMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    AssignPermissionToRoleMutation,
    TError,
    AssignPermissionToRoleMutationVariables,
    TContext
  >,
) => {
  return useMutation<
    AssignPermissionToRoleMutation,
    TError,
    AssignPermissionToRoleMutationVariables,
    TContext
  >({
    mutationKey: ["AssignPermissionToRole"],
    mutationFn: (variables?: AssignPermissionToRoleMutationVariables) =>
      gqlFetcher<AssignPermissionToRoleMutation, AssignPermissionToRoleMutationVariables>(
        AssignPermissionToRoleDocument,
        variables,
      )(),
    ...options,
  });
};

useAssignPermissionToRoleMutation.fetcher = (
  variables: AssignPermissionToRoleMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<AssignPermissionToRoleMutation, AssignPermissionToRoleMutationVariables>(
    AssignPermissionToRoleDocument,
    variables,
    options,
  );

export const RevokePermissionFromRoleDocument = new TypedDocumentString(`
    mutation RevokePermissionFromRole($roleId: ID!, $permissionId: ID!) {
  revokePermissionFromRole(roleId: $roleId, permissionId: $permissionId)
}
    `);

export const useRevokePermissionFromRoleMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    RevokePermissionFromRoleMutation,
    TError,
    RevokePermissionFromRoleMutationVariables,
    TContext
  >,
) => {
  return useMutation<
    RevokePermissionFromRoleMutation,
    TError,
    RevokePermissionFromRoleMutationVariables,
    TContext
  >({
    mutationKey: ["RevokePermissionFromRole"],
    mutationFn: (variables?: RevokePermissionFromRoleMutationVariables) =>
      gqlFetcher<RevokePermissionFromRoleMutation, RevokePermissionFromRoleMutationVariables>(
        RevokePermissionFromRoleDocument,
        variables,
      )(),
    ...options,
  });
};

useRevokePermissionFromRoleMutation.fetcher = (
  variables: RevokePermissionFromRoleMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<RevokePermissionFromRoleMutation, RevokePermissionFromRoleMutationVariables>(
    RevokePermissionFromRoleDocument,
    variables,
    options,
  );

export const UsersDocument = new TypedDocumentString(`
    query Users($filter: UsersFilter, $page: Int, $limit: Int) {
  users(filter: $filter, page: $page, limit: $limit) {
    items {
      id
      email
      firstName
      lastName
      status
      mustChangePassword
      roles
      permissions
      createdAt
      updatedAt
    }
    total
    page
    limit
  }
}
    `);

export const useUsersQuery = <TData = UsersQuery, TError = unknown>(
  variables?: UsersQueryVariables,
  options?: Omit<UseQueryOptions<UsersQuery, TError, TData>, "queryKey"> & {
    queryKey?: UseQueryOptions<UsersQuery, TError, TData>["queryKey"];
  },
) => {
  return useQuery<UsersQuery, TError, TData>({
    queryKey: variables === undefined ? ["Users"] : ["Users", variables],
    queryFn: gqlFetcher<UsersQuery, UsersQueryVariables>(UsersDocument, variables),
    ...options,
  });
};

useUsersQuery.getKey = (variables?: UsersQueryVariables) =>
  variables === undefined ? ["Users"] : ["Users", variables];

useUsersQuery.fetcher = (variables?: UsersQueryVariables, options?: RequestInit["headers"]) =>
  gqlFetcher<UsersQuery, UsersQueryVariables>(UsersDocument, variables, options);

export const UserDocument = new TypedDocumentString(`
    query User($id: ID!) {
  user(id: $id) {
    id
    email
    firstName
    lastName
    status
    mustChangePassword
    roles
    permissions
    createdAt
    updatedAt
  }
}
    `);

export const useUserQuery = <TData = UserQuery, TError = unknown>(
  variables: UserQueryVariables,
  options?: Omit<UseQueryOptions<UserQuery, TError, TData>, "queryKey"> & {
    queryKey?: UseQueryOptions<UserQuery, TError, TData>["queryKey"];
  },
) => {
  return useQuery<UserQuery, TError, TData>({
    queryKey: ["User", variables],
    queryFn: gqlFetcher<UserQuery, UserQueryVariables>(UserDocument, variables),
    ...options,
  });
};

useUserQuery.getKey = (variables: UserQueryVariables) => ["User", variables];

useUserQuery.fetcher = (variables: UserQueryVariables, options?: RequestInit["headers"]) =>
  gqlFetcher<UserQuery, UserQueryVariables>(UserDocument, variables, options);

export const UpdateUserDocument = new TypedDocumentString(`
    mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
  updateUser(id: $id, input: $input) {
    id
    email
    firstName
    lastName
    status
  }
}
    `);

export const useUpdateUserMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<UpdateUserMutation, TError, UpdateUserMutationVariables, TContext>,
) => {
  return useMutation<UpdateUserMutation, TError, UpdateUserMutationVariables, TContext>({
    mutationKey: ["UpdateUser"],
    mutationFn: (variables?: UpdateUserMutationVariables) =>
      gqlFetcher<UpdateUserMutation, UpdateUserMutationVariables>(UpdateUserDocument, variables)(),
    ...options,
  });
};

useUpdateUserMutation.fetcher = (
  variables: UpdateUserMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<UpdateUserMutation, UpdateUserMutationVariables>(
    UpdateUserDocument,
    variables,
    options,
  );

export const DeactivateUserDocument = new TypedDocumentString(`
    mutation DeactivateUser($id: ID!) {
  deactivateUser(id: $id)
}
    `);

export const useDeactivateUserMutation = <TError = unknown, TContext = unknown>(
  options?: UseMutationOptions<
    DeactivateUserMutation,
    TError,
    DeactivateUserMutationVariables,
    TContext
  >,
) => {
  return useMutation<DeactivateUserMutation, TError, DeactivateUserMutationVariables, TContext>({
    mutationKey: ["DeactivateUser"],
    mutationFn: (variables?: DeactivateUserMutationVariables) =>
      gqlFetcher<DeactivateUserMutation, DeactivateUserMutationVariables>(
        DeactivateUserDocument,
        variables,
      )(),
    ...options,
  });
};

useDeactivateUserMutation.fetcher = (
  variables: DeactivateUserMutationVariables,
  options?: RequestInit["headers"],
) =>
  gqlFetcher<DeactivateUserMutation, DeactivateUserMutationVariables>(
    DeactivateUserDocument,
    variables,
    options,
  );
