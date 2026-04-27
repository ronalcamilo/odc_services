import { z } from "zod";

import { requireAuth, type AppContext } from "../../graphql/context.js";
import { badInputError } from "../../graphql/errors.js";

import { invitationsService } from "./invitations.service.js";

const InviteSchema = z.object({
  input: z.object({
    email: z.string().email().max(254),
    roleId: z.string().uuid(),
  }),
});

const AcceptSchema = z.object({
  input: z.object({
    token: z.string().min(20).max(200),
    password: z.string().min(8).max(200),
    firstName: z.string().min(1).max(80),
    lastName: z.string().min(1).max(80),
  }),
});

export const resolvers = {
  Query: {
    async pendingInvitations(_: unknown, __: unknown, ctx: AppContext) {
      requireAuth(ctx);
      return invitationsService.listPending();
    },
  },

  Mutation: {
    async inviteUser(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = InviteSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return invitationsService.invite({
        email: parsed.data.input.email,
        roleId: parsed.data.input.roleId,
        invitedById: ctx.user.id,
      });
    },

    async acceptInvitation(_: unknown, args: unknown, ctx: AppContext) {
      const parsed = AcceptSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      const userAgent = ctx.req.headers?.["user-agent"];
      return invitationsService.accept({
        token: parsed.data.input.token,
        password: parsed.data.input.password,
        firstName: parsed.data.input.firstName,
        lastName: parsed.data.input.lastName,
        userAgent: typeof userAgent === "string" ? userAgent : null,
        ip: ctx.req.ip ?? null,
      });
    },
  },
};
