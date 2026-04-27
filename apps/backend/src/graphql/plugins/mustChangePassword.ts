import type { ApolloServerPlugin } from "@apollo/server";
import { Kind } from "graphql";

import type { AppContext } from "../context.js";
import { mustChangePasswordError } from "../errors.js";

const ALLOWED_FIELDS = new Set([
  "me",
  "changePassword",
  "logout",
  "__typename",
  "__schema",
  "__type",
]);

export const mustChangePasswordPlugin: ApolloServerPlugin<AppContext> = {
  async requestDidStart() {
    return {
      async didResolveOperation({ contextValue, operation }) {
        if (contextValue.user?.mustChangePassword !== true) return;
        if (!operation) return;

        for (const sel of operation.selectionSet.selections) {
          if (sel.kind !== Kind.FIELD) continue;
          if (!ALLOWED_FIELDS.has(sel.name.value)) {
            throw mustChangePasswordError();
          }
        }
      },
    };
  },
};
