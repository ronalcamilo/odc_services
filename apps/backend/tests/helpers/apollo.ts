import { ApolloServer, type GraphQLResponse } from "@apollo/server";

import type { AppContext, AuthUser } from "../../src/graphql/context.js";
import { mustChangePasswordPlugin } from "../../src/graphql/plugins/mustChangePassword.js";
import { schema } from "../../src/graphql/schema.js";

export interface CreateTestServerOpts {
  user?: AuthUser | null;
}

export interface TestServer {
  apollo: ApolloServer<AppContext>;
  executeOperation: (
    op: { query: string; variables?: Record<string, unknown> },
    overrides?: { user?: AuthUser | null },
  ) => Promise<GraphQLResponse>;
  stop: () => Promise<void>;
}

export async function createTestServer(opts: CreateTestServerOpts = {}): Promise<TestServer> {
  const apollo = new ApolloServer<AppContext>({
    schema,
    plugins: [mustChangePasswordPlugin],
  });
  await apollo.start();

  const defaultUser = opts.user ?? null;

  return {
    apollo,
    executeOperation: async (op, overrides = {}) => {
      const user = overrides.user !== undefined ? overrides.user : defaultUser;
      const ctx: AppContext = {
        user: user ?? null,
        // req is not needed for in-process operations; cast through unknown.
        req: {} as never,
      };
      return apollo.executeOperation(op, { contextValue: ctx });
    },
    stop: async () => {
      await apollo.stop();
    },
  };
}
