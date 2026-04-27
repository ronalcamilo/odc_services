import { z } from "zod";

import { requireAuth, type AppContext } from "../../graphql/context.js";
import { badInputError } from "../../graphql/errors.js";

import { rolesService } from "./roles.service.js";

const RoleNameSchema = z
  .string()
  .min(2)
  .max(60)
  .regex(/^[A-Z][A-Z0-9_]*$/, "Role name must be UPPER_SNAKE_CASE");

const CreateSchema = z.object({
  input: z.object({
    name: RoleNameSchema,
    description: z.string().max(500).nullable().optional(),
  }),
});

const UpdateSchema = z.object({
  id: z.string().uuid(),
  input: z.object({
    description: z.string().max(500).nullable().optional(),
  }),
});

const IdSchema = z.object({ id: z.string().uuid() });

const UserRoleSchema = z.object({
  userId: z.string().uuid(),
  roleId: z.string().uuid(),
});

const RolePermissionSchema = z.object({
  roleId: z.string().uuid(),
  permissionId: z.string().uuid(),
});

export const resolvers = {
  Query: {
    async roles(_: unknown, __: unknown, ctx: AppContext) {
      requireAuth(ctx);
      return rolesService.listRoles();
    },

    async role(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = IdSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return rolesService.getRole(parsed.data.id);
    },

    async permissions(_: unknown, __: unknown, ctx: AppContext) {
      requireAuth(ctx);
      return rolesService.listPermissions();
    },
  },

  Mutation: {
    async createRole(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = CreateSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return rolesService.createRole({
        name: parsed.data.input.name,
        description: parsed.data.input.description ?? null,
      });
    },

    async updateRole(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = UpdateSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return rolesService.updateRole(parsed.data.id, parsed.data.input);
    },

    async deleteRole(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = IdSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return rolesService.deleteRole(parsed.data.id);
    },

    async assignRoleToUser(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = UserRoleSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return rolesService.assignRoleToUser(parsed.data);
    },

    async revokeRoleFromUser(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = UserRoleSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return rolesService.revokeRoleFromUser(parsed.data);
    },

    async assignPermissionToRole(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = RolePermissionSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return rolesService.assignPermissionToRole(parsed.data);
    },

    async revokePermissionFromRole(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = RolePermissionSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return rolesService.revokePermissionFromRole(parsed.data);
    },
  },
};
