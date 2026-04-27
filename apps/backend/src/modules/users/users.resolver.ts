import { z } from "zod";

import { requireAuth, type AppContext } from "../../graphql/context.js";
import { badInputError, forbiddenError, notFoundError } from "../../graphql/errors.js";

import { usersService } from "./users.service.js";

const UsersFilterSchema = z
  .object({
    search: z.string().min(1).max(120).optional(),
    role: z.string().min(1).max(60).optional(),
    status: z.enum(["ACTIVE", "INACTIVE", "PENDING"]).optional(),
  })
  .optional();

const ListUsersArgsSchema = z.object({
  filter: UsersFilterSchema,
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
});

const UpdateUserSchema = z.object({
  id: z.string().uuid(),
  input: z.object({
    firstName: z.string().min(1).max(80).nullable().optional(),
    lastName: z.string().min(1).max(80).nullable().optional(),
  }),
});

const IdSchema = z.object({ id: z.string().uuid() });

export const resolvers = {
  Query: {
    async users(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = ListUsersArgsSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return usersService.listPaginated(parsed.data);
    },

    async user(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = IdSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      const user = await usersService.findById(parsed.data.id);
      if (!user) throw notFoundError("User not found");
      return user;
    },
  },

  Mutation: {
    async updateUser(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = UpdateUserSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      const { id, input } = parsed.data;
      const isSelf = ctx.user.id === id;
      const canUpdateOthers = ctx.user.permissions.includes("users:update");
      if (!isSelf && !canUpdateOthers) {
        throw forbiddenError("Cannot update other users");
      }
      return usersService.update(id, input);
    },

    async deactivateUser(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = IdSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      if (parsed.data.id === ctx.user.id) {
        throw forbiddenError("Cannot deactivate yourself");
      }
      return usersService.deactivate(parsed.data.id);
    },
  },
};
