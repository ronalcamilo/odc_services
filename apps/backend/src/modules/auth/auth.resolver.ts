import { z } from "zod";

import { requireAuth, type AppContext } from "../../graphql/context.js";
import { badInputError, notFoundError } from "../../graphql/errors.js";
import { usersService } from "../users/users.service.js";

import { authService } from "./auth.service.js";

const LoginSchema = z.object({
  input: z.object({
    email: z.string().email().max(254),
    password: z.string().min(1).max(200),
  }),
});

const RefreshSchema = z.object({
  refreshToken: z.string().min(20).max(2000),
});

const LogoutSchema = z.object({
  refreshToken: z.string().min(20).max(2000),
});

const ChangePasswordSchema = z.object({
  input: z.object({
    currentPassword: z.string().min(1).max(200),
    newPassword: z.string().min(8, "Password must be at least 8 characters").max(200),
  }),
});

function sessionFromCtx(ctx: AppContext): {
  userAgent: string | null;
  ip: string | null;
} {
  const userAgent = ctx.req.headers?.["user-agent"];
  return {
    userAgent: typeof userAgent === "string" ? userAgent : null,
    ip: ctx.req.ip ?? null,
  };
}

export const resolvers = {
  Query: {
    async me(_: unknown, __: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const user = await usersService.findById(ctx.user.id);
      if (!user) throw notFoundError("User not found");
      return user;
    },
  },

  Mutation: {
    async login(_: unknown, args: unknown, ctx: AppContext) {
      const parsed = LoginSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      const session = sessionFromCtx(ctx);
      return authService.login({
        email: parsed.data.input.email,
        password: parsed.data.input.password,
        userAgent: session.userAgent,
        ip: session.ip,
      });
    },

    async refreshToken(_: unknown, args: unknown, ctx: AppContext) {
      const parsed = RefreshSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      const session = sessionFromCtx(ctx);
      return authService.refreshAccessToken({
        refreshToken: parsed.data.refreshToken,
        userAgent: session.userAgent,
        ip: session.ip,
      });
    },

    async logout(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = LogoutSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return authService.logout({ refreshToken: parsed.data.refreshToken });
    },

    async logoutAll(_: unknown, __: unknown, ctx: AppContext) {
      requireAuth(ctx);
      return authService.logoutAll({ userId: ctx.user.id });
    },

    async changePassword(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = ChangePasswordSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return authService.changePassword({
        userId: ctx.user.id,
        currentPassword: parsed.data.input.currentPassword,
        newPassword: parsed.data.input.newPassword,
      });
    },
  },
};
