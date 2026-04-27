import { z } from "zod";

import type { AppContext } from "../../graphql/context.js";
import { badInputError } from "../../graphql/errors.js";

import { passwordResetService } from "./password-reset.service.js";

const RequestSchema = z.object({
  email: z.string().email().max(254),
});

const ResetSchema = z.object({
  token: z.string().min(20).max(200),
  newPassword: z.string().min(8).max(200),
});

export const resolvers = {
  Mutation: {
    async requestPasswordReset(_: unknown, args: unknown, _ctx: AppContext) {
      const parsed = RequestSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return passwordResetService.request({ email: parsed.data.email });
    },

    async resetPassword(_: unknown, args: unknown, _ctx: AppContext) {
      const parsed = ResetSchema.safeParse(args);
      if (!parsed.success) throw badInputError("Invalid input", parsed.error);
      return passwordResetService.reset({
        token: parsed.data.token,
        newPassword: parsed.data.newPassword,
      });
    },
  },
};
