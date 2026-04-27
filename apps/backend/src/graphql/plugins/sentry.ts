import type { ApolloServerPlugin, GraphQLRequestListener } from "@apollo/server";

import { Sentry, shouldReportToSentry } from "../../lib/sentry.js";
import type { AppContext } from "../context.js";

export const sentryPlugin: ApolloServerPlugin<AppContext> = {
  async requestDidStart(): Promise<GraphQLRequestListener<AppContext>> {
    return {
      async didEncounterErrors(ctx) {
        for (const err of ctx.errors) {
          if (!shouldReportToSentry(err)) continue;
          Sentry.captureException(err, {
            extra: {
              operationName: ctx.request.operationName ?? null,
              query: ctx.request.query ?? null,
            },
          });
        }
      },
    };
  },
};
