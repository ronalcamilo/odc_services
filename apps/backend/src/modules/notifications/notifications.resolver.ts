import { z } from "zod";

import { requireAuth, type AppContext } from "../../graphql/context.js";
import { badInputError } from "../../graphql/errors.js";

import { notificationsService } from "./notifications.service.js";

const RegisterSchema = z.object({
  token: z.string().min(8).max(2048),
  platform: z.enum(["ios", "android", "web"]),
});

const UnregisterSchema = z.object({
  token: z.string().min(8).max(2048),
});

const TestSchema = z.object({
  userId: z.string().uuid(),
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(500),
});

export const resolvers = {
  Mutation: {
    async registerDeviceToken(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = RegisterSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return notificationsService.registerDeviceToken({
        userId: ctx.user.id,
        token: parsed.data.token,
        platform: parsed.data.platform,
      });
    },

    async unregisterDeviceToken(_: unknown, args: unknown, ctx: AppContext) {
      requireAuth(ctx);
      const parsed = UnregisterSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return notificationsService.unregisterDeviceToken({
        userId: ctx.user.id,
        token: parsed.data.token,
      });
    },

    async sendTestNotification(_: unknown, args: unknown) {
      const parsed = TestSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return notificationsService.sendToUser(parsed.data.userId, {
        title: parsed.data.title,
        body: parsed.data.body,
        data: { kind: "test" },
      });
    },
  },
};
